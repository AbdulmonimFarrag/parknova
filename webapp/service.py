"""Explicit, role-checked web commands over the original parking models.

No parking rules are duplicated here. Every command delegates to scps. A single
application lock covers persistence and rollback as well as model mutations.
"""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote
from uuid import uuid4
import base64
import copy
import math
import threading

from scps import (AdministrationSystem, SecurityGuard, EnforcementOfficer,
                  UniversityMember, GuestUser, Vehicle, GuestDetails, CardDetails,
                  ViolationType, require, ParkingError)
from scps.adapters import ANPRCamera, QrRenderer
from scps.demo import create_demo
from scps.storage import ProgramStore
from scps.uploads import validate_file
from scps.parking import ParkingSpot


def iso(value):
    return value.isoformat() if value else None


def date(value):
    result = datetime.fromisoformat(str(value).replace('Z', '+00:00'))
    require(result.tzinfo is not None, 'Choose a date, time and timezone.')
    return result


def flag(data, key, default=False):
    value = data.get(key, default)
    require(type(value) is bool, key + ' must be true or false.')
    return value


class CampusService:
    def __init__(self, directory):
        self.root = Path(directory).resolve()
        self.root.mkdir(parents=True, exist_ok=True)
        self.store = ProgramStore(self.root / 'state.json')
        self.lock = threading.RLock()
        self.sessions = {}
        self.pending = {}
        self.uploads = {}
        if self.store.path.exists():
            self.system, self.clock = self.store.load()
        else:
            self.system, self.clock = create_demo()
        self.configure()
        self.save()

    def configure(self):
        self.system.upload_directory = str(self.root / 'documents')
        self.system.qr_renderer = QrRenderer(self.root / 'qr')

    def restore_original_campus_size(self):
        """Expand the four original zones without replacing saved bays or records."""
        capacities = {'student': 120, 'faculty_staff': 60, 'visitor': 40, 'accessible': 16}
        with self.lock:
            for zone, capacity in capacities.items():
                lot = next((l for l in self.system.lots if l.zone_type.value == zone), None)
                if lot is None or len(lot.spots) >= capacity:
                    continue
                number = max((sp.spot_number for sp in lot.spots), default=0)
                for offset in range(1, capacity - len(lot.spots) + 1):
                    spot = ParkingSpot(number + offset, zone == 'accessible')
                    spot.lot = lot
                    lot.spots.append(spot)
                lot.total_capacity = len(lot.spots)
                self.system.publish(lot)
            self.save()

    def save(self):
        self.store.save(self.system, self.clock)

    def maintain(self):
        """Persist deadline transitions; recover committed records on disk errors."""
        with self.lock:
            try:
                self.system.tick()
                self.save()
            except Exception:
                self.system, self.clock = self.store.load()
                self.configure()
                for candidate in self.pending.values():
                    candidate.system = self.system
                raise

    def actor(self, token, roles=None):
        session = self.sessions.get(token)
        require(session and session['expires'] > datetime.now(timezone.utc), 'Please sign in again.')
        user = next((u for u in self.system.users if u.user_id == session['user']), None)
        if user is None:
            user = self.pending.get(session['user'])
            if user:
                self.system.sso_candidate = user
        require(user is not None, 'Please sign in again.')
        user.logged_in = True
        self.system.current_user = user
        if roles:
            self.system.authorized(user, roles)
        elif user in self.system.users:
            self.system.authorized(user, (UniversityMember, GuestUser, SecurityGuard,
                                          EnforcementOfficer, AdministrationSystem))
        return user

    def login(self, data, guest=False):
        with self.lock:
            if guest:
                user = self.system.register_guest_account(data.get('name', ''), data.get('email', ''), data.get('password', ''))
                new = False
            else:
                name = data.get('username', '')
                if name in self.system.sso.identities:
                    user, new = self.system.login_sso(name, data.get('password', ''))
                    if new:
                        # Allow independent incomplete SSO sessions to coexist.
                        self.system.sso_candidate = user
                        self.pending[user.user_id] = user
                else:
                    user = self.system.authenticate(name, data.get('password', ''))
                    new = False
            token = uuid4().hex + uuid4().hex
            self.sessions[token] = {'user': user.user_id, 'expires': datetime.now(timezone.utc) + timedelta(hours=12)}
            self.save()
            return token, {'user': user.get_profile(), 'registration_required': new}

    def logout(self, token):
        with self.lock:
            # Domain login state is shared, but web sessions are independent.
            self.sessions.pop(token, None)

    def upload(self, token, data):
        with self.lock:
            user = self.actor(token)
            require(isinstance(data.get('content'), str), 'Choose a file.')
            try:
                content = base64.b64decode(data['content'], validate=True)
            except (ValueError, TypeError):
                raise ParkingError('Invalid upload.')
            require(0 < len(content) <= 5 * 1024 * 1024, 'File must be between 1 byte and 5 MB.')
            suffix = Path(str(data.get('name', ''))).suffix.lower()
            require(suffix in ('.pdf', '.png', '.jpg', '.jpeg'), 'Select a PDF, PNG or JPEG.')
            upload_id = uuid4().hex
            path = self.root / 'incoming' / (upload_id + suffix)
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
            try:
                validate_file(path)
            except Exception:
                path.unlink(missing_ok=True)
                raise
            self.uploads[upload_id] = (user.user_id, path)
            return {'upload_id': upload_id, 'name': Path(data.get('name', '')).name, 'size': len(content)}

    def file(self, user, data, key='upload_id'):
        value = self.uploads.get(data.get(key))
        require(value and value[0] == user.user_id, 'Upload the required document first.')
        return str(value[1])

    def command(self, token, action, d):
        with self.lock:
            require(isinstance(action, str) and isinstance(d, dict), 'Enter a valid action and form data.')
            user = self.actor(token)
            # Keep a complete graph snapshot. Failed commands cannot leave half a
            # permit, partial occupancy or a partially updated profile behind.
            backup_system, backup_clock, backup_pending = copy.deepcopy((self.system, self.clock, self.pending),
                                                        {id(self.system.lock): threading.RLock()})
            try:
                self.system.tick()
                result = self.dispatch(user, action, d)
                self.save()
                return result or {'message': 'Saved successfully.'}
            except BaseException:
                self.system, self.clock, self.pending = backup_system, backup_clock, backup_pending
                self.configure()
                raise

    def dispatch(self, u, action, d):
        s = self.system
        member = lambda: s.authorized(u, UniversityMember)
        admin = lambda: s.authorized(u, AdministrationSystem)
        security = lambda: s.authorized(u, (SecurityGuard, AdministrationSystem))
        enforcement = lambda: s.authorized(u, (EnforcementOfficer, AdministrationSystem))
        if action == 'profile':
            u.update_profile(d.get('name', ''), d.get('email', ''))
        elif action == 'vehicle.register':
            require(isinstance(u, UniversityMember), 'A university member account is required.')
            v = Vehicle(d.get('plate', ''), d.get('make', ''), d.get('model', ''), d.get('color', ''))
            if not u.vehicles:
                u.register(d.get('name', u.full_name), u.university_id, v)
            else:
                member()
                s.register_vehicle(u, v)
            return {'message': 'Registration Successful', 'id': v.vehicle_id}
        elif action == 'vehicle.switch':
            member()
            s.switch_vehicle(u, d.get('vehicle_id'))
        elif action == 'vehicle.deactivate':
            member()
            s.find(u.vehicles, d.get('vehicle_id'), 'vehicle_id').deactivate()
        elif action == 'license.submit':
            member()
            s.submit_license(u, d.get('vehicle_id'), self.file(u, d), date(d.get('expires_at')))
        elif action == 'permit.request':
            member()
            v = s.find(u.vehicles, d.get('vehicle_id'), 'vehicle_id')
            if d.get('upload_id'):
                s.submit_license(u, v.vehicle_id, self.file(u, d), date(d.get('expires_at')))
            p = s.request_permit(u, v.vehicle_id, '')
            return {'message': 'Your request has been received and will be reviewed within 24 hours.', 'id': p.permit_id}
        elif action == 'permit.summer':
            member()
            s.submit_summer_proof(u, d.get('permit_id'), self.file(u, d))
        elif action == 'permit.review':
            admin()
            s.review_permit(u, d.get('permit_id'), flag(d, 'approve'), d.get('reason', ''), flag(d, 'accessible'))
        elif action in ('permit.suspend', 'permit.cancel'):
            admin()
            p = s.find(s.permits, d.get('permit_id'), 'permit_id')
            if action == 'permit.suspend':
                days = float(d.get('days', 14))
                require(math.isfinite(days) and 0 < days <= 365, 'Choose 1 to 365 suspension days.')
                p.suspend(days)
            else:
                p.cancel()
            s.access_log._record('PERMIT_' + p.status.value.upper(), p.vehicle.plate_number, u.user_id, d.get('reason', ''))
            s.notify(p.owner, 'Permit ' + p.status.value + '. ' + d.get('reason', ''), True)
        elif action == 'license.review':
            admin()
            s.review_license(u, d.get('vehicle_id'), flag(d, 'approve'), d.get('reason', ''))
        elif action == 'permit.zones':
            admin()
            lots = d.get('lot_ids')
            require(isinstance(lots, list) and all(isinstance(x, str) for x in lots), 'Choose eligible parking zones.')
            s.assign_zones(u, d.get('permit_id'), lots)
        elif action == 'guest.request':
            require(isinstance(u, (UniversityMember, GuestUser)), 'A host or guest account is required.')
            details = GuestDetails(d.get('name', u.full_name), d.get('email', u.email), d.get('plate', ''),
                                   d.get('national_id', ''), d.get('purpose', ''), date(d.get('valid_from')),
                                   date(d.get('valid_to')), make=d.get('make', ''), model=d.get('model', ''), color=d.get('color', ''))
            if isinstance(u, GuestUser):
                g = s.submit_guest_visit(u, d.get('host_email', ''), details, d.get('lot_id'))
            else:
                g = s.request_guest(u, details, d.get('lot_id'), flag(d, 'automatic'))
            return {'message': 'Guest request ' + g.status.value + '.', 'id': g.pass_id}
        elif action == 'guest.review':
            security()
            s.review_guest(u, d.get('pass_id'), flag(d, 'approve'), d.get('reason', ''), d.get('identity', ''))
        elif action == 'queue.join':
            member()
            e = s.join_waitlist(u, d.get('lot_id'))
            return {'message': 'You joined the waitlist. Position ' + str(e.get_position()) + '.'}
        elif action == 'queue.leave':
            member()
            e = s.find(s.waitlist, d.get('entry_id'), 'entry_id')
            require(e.user is u and e.active, 'Choose your active waitlist entry.')
            e.remove()
            s.publish(e.lot)
        elif action in ('reservation.confirm', 'reservation.cancel'):
            member()
            if action.endswith('confirm'):
                s.confirm_reservation(u, d.get('reservation_id'))
            else:
                s.cancel_reservation(u, d.get('reservation_id'))
        elif action in ('gate.enter', 'gate.exit', 'gate.deny', 'gate.override', 'gate.scan'):
            security()
            gate_id, number = d.get('gate_id'), d.get('plate', '')
            if action == 'gate.enter':
                r = s.enter(u, gate_id, number, d.get('qr', ''))
            elif action == 'gate.exit':
                r = s.exit(u, gate_id, number)
            elif action == 'gate.deny':
                r = s.deny(u, gate_id, number, d.get('reason', ''))
            elif action == 'gate.override':
                r = s.enter(u, gate_id, number, override=(d.get('denial_id'), d.get('reason', '')))
            else:
                r = s.scan_entry(u, gate_id, ANPRCamera().scan(number, float(d.get('confidence', 1))))
            return {'message': r.reason, 'granted': r.granted, 'event_id': r.event_id}
        elif action.startswith('gate.'):
            security()
            gate = s.find(s.gates, d.get('gate_id'), 'gate_id')
            if action == 'gate.cache':
                gate.prepare_offline_cache(u)
            elif action == 'gate.disconnect':
                gate.is_online = False
            elif action == 'gate.sync':
                gate.is_online = True
                count = gate.sync_offline_events(u)
                return {'message': str(count) + ' offline events synchronized.'}
            elif action == 'gate.close':
                gate.close_barrier()
            else:
                raise ParkingError('Unknown gate action.')
        elif action in ('sensor.update', 'sensor.correct'):
            security()
            if action == 'sensor.update':
                s.update_occupancy(d.get('lot_id'), d.get('spot_id'), flag(d, 'occupied'), date(d['observed_at']) if d.get('observed_at') else None)
            else:
                s.correct_occupancy(u, d.get('lot_id'), d.get('spot_id'), flag(d, 'occupied'), d.get('reason', ''))
        elif action == 'log.correct':
            security()
            s.correct_gate_record(u, d.get('log_id'), d.get('plate', ''), d.get('reason', ''))
        elif action == 'violation.log':
            enforcement()
            rule = s.find(s.violation_types, d.get('code'), 'code')
            r = s.log_violation(u, d.get('plate', ''), rule, self.file(u, d), d.get('lot_id'))
            return {'message': 'Citation recorded. ' + ('Owner notified.' if r.owner else 'Unregistered vehicle. Security notified.'), 'id': r.violation_id}
        elif action == 'permit.check':
            enforcement()
            valid = s.check_permit(d.get('plate', ''), d.get('lot_id'))
            return {'message': 'Permit valid for this zone.' if valid else 'No valid permit for this zone.', 'valid': valid}
        elif action == 'fine.pay':
            member()
            card = CardDetails(d.get('token', 'approve'), method=d.get('method', 'card'))
            require(card.method in ('card', 'wallet'), 'Choose card or wallet.')
            payment = s.pay_fine(u, d.get('fine_id'), card, d.get('request_id') or None)
            return {'message': 'Payment ' + payment.status.value + '.', 'status': payment.status.value,
                    'receipt': payment.generate_receipt() if payment.status.value == 'success' else None}
        elif action == 'fine.pay-all':
            member()
            batch = str(d.get('batch_id', '')).strip()
            require(8 <= len(batch) <= 100 and ':' not in batch, 'A payment batch reference is required.')
            card = CardDetails(d.get('token', 'approve'), method=d.get('method', 'card'))
            require(card.method in ('card', 'wallet'), 'Choose card or wallet.')
            due = [f for f in s.fines if f.owner is u and f.status.value in ('unpaid', 'overdue')]
            prior = [p for f in s.fines if f.owner is u for p in f.payments if p.request_id.startswith(batch + ':')]
            require(due or prior, 'There are no payable fines on this account.')
            payments = [s.pay_fine(u, f.fine_id, card, batch + ':' + f.fine_id) for f in due] or prior
            successful = [p for p in payments if p.status.value == 'success']
            receipts = [p.generate_receipt() for p in successful]
            return {'message': str(len(successful)) + ' of ' + str(len(payments)) + ' fines paid.',
                    'status': 'success' if len(successful) == len(payments) else 'failed',
                    'receipt': '\n\n'.join(receipts) if receipts else None}
        elif action == 'fine.appeal':
            member()
            s.appeal_fine(u, d.get('fine_id'), d.get('statement', ''))
        elif action == 'appeal.review':
            admin()
            s.review_appeal(u, d.get('appeal_id'), d.get('decision', ''), d.get('reason', ''), d.get('amount'))
        elif action == 'rule.amount':
            admin()
            s.set_fine_amount(u, s.find(s.violation_types, d.get('code'), 'code'), d.get('amount'))
        elif action == 'rule.add':
            admin()
            rule = ViolationType(d.get('code', ''), d.get('name', ''), d.get('amount'))
            require(not any(r.code == rule.code for r in s.violation_types), 'Code already exists.')
            s.violation_types.append(rule)
        elif action == 'lot.add':
            admin()
            capacity = int(d.get('capacity', 0))
            require(1 <= capacity <= 1000, 'Choose a demo capacity from 1 to 1,000 spaces.')
            require(not any(l.name.casefold() == str(d.get('name', '')).strip().casefold() for l in s.lots), 'Choose a unique parking zone name.')
            lot = s.add_lot(d.get('name', ''), d.get('zone', ''), capacity)
            s.access_log._record('LOT_CONFIGURED', '', u.user_id, lot.name, lot.lot_id)
            return {'message': 'Parking zone and its entrance gate configured.', 'id': lot.lot_id}
        elif action == 'vehicle.emergency':
            admin()
            s.authorize_emergency(u, d.get('vehicle_id'))
        elif action == 'report.generate':
            admin()
            report = s.generate_report(u, date(d.get('start')), date(d.get('end')))
            return {'message': 'Report generated.', 'report': report}
        elif action == 'clock.advance':
            admin()
            minutes = float(d.get('minutes', 0))
            require(math.isfinite(minutes) and 0 < minutes <= 5270400, 'Enter 1 to 5,270,400 minutes.')
            self.clock.advance(minutes)
            s.tick()
            return {'message': 'Demo time advanced. Expiry rules applied.', 'now': iso(s.now())}
        else:
            raise ParkingError('Unknown action.')

    def notice(self, n):
        return {'id': n.notification_id, 'message': n.message, 'time': iso(n.sent_at),
                'channel': 'email' if getattr(n, 'to_address', '') else 'app', 'to': getattr(n, 'to_address', ''),
                'qr': getattr(n, 'qr_code', '')}

    def snapshot(self, token):
        with self.lock:
            u = self.actor(token)
            s = self.system
            s.tick()
            self.save()
            admin = isinstance(u, AdministrationSystem)
            guard = isinstance(u, (SecurityGuard, AdministrationSystem))
            officer = isinstance(u, (EnforcementOfficer, AdministrationSystem))
            staff = guard or officer
            registered = u in s.users
            if not registered:
                return {'user': u.get_profile(), 'registration_required': True, 'now': iso(s.now())}
            vehicles = s.vehicles if staff else getattr(u, 'vehicles', [])
            permits = s.permits if staff else getattr(u, 'permits', [])
            guests = [g for g in s.guest_passes if guard or g.host is u or getattr(g, 'account', None) is u]
            fines = [f for f in s.fines if officer or f.owner is u]
            appeals = [a for a in s.appeals if admin or a.fine.owner is u]
            reservations = [r for r in s.reservations if staff or r.entry.user is u]
            queue = [e for e in s.waitlist if staff or e.user is u]
            def document(path, kind, identity):
                return '/api/document/' + kind + '/' + quote(identity) if path else None
            free_by_lot = {l.lot_id: {sp.spot_id for sp in s.free_spots(l)} for l in s.lots}
            return {
                'user': u.get_profile(), 'registration_required': False, 'now': iso(s.now()),
                'semester_end': iso(s.semester_end()), 'policy': vars(s.policy),
                'vehicles': [{'id': v.vehicle_id, 'plate': v.plate_number, 'make': v.make, 'model': v.model, 'color': v.color,
                              'active': v.is_active, 'emergency': v.emergency, 'owner': v.owner.full_name,
                              'license_status': v.license_status, 'license_expiry': iso(v.license_expires_at),
                              'document': document(v.license_ref, 'license', v.vehicle_id), 'inside': s.is_inside(v.plate_number)} for v in vehicles],
                'permits': [{'id': p.permit_id, 'plate': p.vehicle.plate_number, 'owner': p.owner.full_name,
                             'type': p.type.value, 'status': p.status.value, 'qr': p.qr_code, 'reason': p.reason,
                             'submitted': iso(p.submitted_at), 'expires': iso(p.expiry_date), 'issued': iso(p.issue_date),
                             'suspended_until': iso(p.suspended_until), 'zones': [l.name for l in p.valid_in],
                             'document': document(p.document_ref, 'permit', p.permit_id),
                             'summer_proof': document(p.summer_proof_ref, 'summer', p.permit_id),
                             'accessible_verified': bool(p.accessible_verified_by), 'delay_alerted': p.delay_alerted} for p in permits],
                'lots': [{'id': l.lot_id, 'name': l.name, 'zone': l.zone_type.value, 'capacity': l.total_capacity,
                          'free': l.get_availability(), 'occupied': sum(sp.is_occupied for sp in l.spots),
                          'waiting': sum(e.active and e.lot is l for e in s.waitlist),
                          'eligible': bool(isinstance(u, UniversityMember) and s.current_permit(u) and s.current_permit(u).allows(l)),
                          'spots': [{'id': sp.spot_id, 'number': sp.spot_number, 'occupied': sp.is_occupied,
                                     'available': sp.spot_id in free_by_lot[l.lot_id],
                                     'reserved': not sp.is_occupied and sp.spot_id not in free_by_lot[l.lot_id],
                                     'plate': sp.occupied_plate if staff else '', 'accessible': sp.is_accessible,
                                     'sensor_time': iso(sp.sensor_time)} for sp in l.spots]} for l in s.lots],
                'guests': [{'id': g.pass_id, 'name': g.details.name, 'email': g.details.email, 'plate': g.details.plate,
                            'make': g.details.make, 'model': g.details.model, 'color': g.details.color,
                            'purpose': g.details.purpose, 'host': g.host.full_name, 'host_email': g.host.email,
                            'lot': g.lot.name, 'lot_id': g.lot.lot_id, 'from': iso(g.details.valid_from), 'to': iso(g.details.valid_to),
                            'status': g.status.value, 'reason': g.reason, 'qr': g.qr_code,
                            'entered': iso(g.entered_at), 'exited': iso(g.exited_at),
                            'notifications': [self.notice(n) for n in g.notifications]} for g in guests],
                'fines': [{'id': f.fine_id, 'amount': str(f.amount), 'status': f.status.value, 'owner': f.owner.full_name,
                           'plate': f.violation.plate_number, 'code': f.violation.type.code, 'name': f.violation.type.name,
                           'lot': f.violation.lot.name,
                           'issued': iso(f.issue_date), 'due': iso(f.due_at), 'evidence': document(f.violation.photo_ref, 'evidence', f.violation.violation_id),
                           'payments': [{'id': p.payment_id, 'status': p.status.value, 'amount': str(p.amount),
                                         'request_id': p.request_id, 'paid_at': iso(p.paid_at), 'transaction_id': p.transaction_id,
                                         'receipt': p.generate_receipt() if p.status.value == 'success' else None} for p in f.payments]} for f in fines],
                'appeals': [{'id': a.appeal_id, 'fine_id': a.fine.fine_id, 'plate': a.fine.violation.plate_number,
                             'amount': str(a.fine.amount), 'statement': a.statement, 'decision': a.decision, 'reason': a.reason} for a in appeals],
                'reservations': [{'id': r.reservation_id, 'lot': r.entry.lot.name, 'spot': r.spot.spot_number,
                                  'owner': r.entry.user.full_name, 'status': r.status.value, 'start': iso(r.start_time), 'expires': iso(r.hold_expiry)} for r in reservations],
                'queue': [{'id': e.entry_id, 'lot': e.lot.name, 'owner': e.user.full_name, 'active': e.active,
                           'position': e.get_position() if e.active else None, 'joined': iso(e.joined_at)} for e in queue],
                'gates': [{'id': g.gate_id, 'name': g.location, 'lot': g.lot.name, 'lot_id': g.lot.lot_id,
                           'online': g.is_online, 'open': g.barrier_open, 'cache_expiry': iso(g.cache_expiry),
                           'cache_count': len(g.cached_permits), 'pending': len(g.offline_events),
                           'conflicts': len(g.sync_conflicts)} for g in s.gates] if guard else [],
                'logs': [{'id': e.log_id, 'time': iso(e.timestamp), 'event': e.event_type, 'plate': e.plate_number,
                          'reason': e.reason, 'lot_id': e.lot_id, 'gate_id': e.gate_id, 'actor_id': e.actor_id} for e in reversed(s.access_log.entries)] if guard else [],
                'violations': [{'id': v.violation_id, 'plate': v.plate_number, 'code': v.type.code,
                                'lot': v.lot.name, 'owner': v.owner.full_name if v.owner else 'Unregistered',
                                'time': iso(v.timestamp), 'evidence': document(v.photo_ref, 'evidence', v.violation_id)} for v in s.violations] if officer else [],
                'rules': [{'code': r.code, 'name': r.name, 'amount': str(r.amount)} for r in s.violation_types],
                'users': [x.get_profile() for x in s.users] if admin else [],
                'notifications': [self.notice(n) for n in reversed(u.notifications)] +
                                 [self.notice(n) for g in guests if getattr(g, 'account', None) is u for n in reversed(g.notifications)],
                'mail': [self.notice(n) for n in reversed(s.outbox)] if admin else [],
            }

    def document(self, token, kind, identity):
        with self.lock:
            u = self.actor(token)
            s = self.system
            staff = isinstance(u, (AdministrationSystem, SecurityGuard, EnforcementOfficer))
            if kind == 'license':
                r = s.find(s.vehicles, identity, 'vehicle_id')
                require(staff or r.owner is u, 'This document belongs to another account.')
                path = r.license_ref
            elif kind in ('permit', 'summer'):
                r = s.find(s.permits, identity, 'permit_id')
                require(staff or r.owner is u, 'This document belongs to another account.')
                path = r.document_ref if kind == 'permit' else r.summer_proof_ref
            elif kind == 'evidence':
                r = s.find(s.violations, identity, 'violation_id')
                require(staff or r.owner is u, 'This evidence belongs to another account.')
                path = r.photo_ref
            else:
                raise ParkingError('Document was not found.')
            require(path and Path(path).is_file(), 'Document was not found.')
            return Path(path)
