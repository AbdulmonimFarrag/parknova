"""Discover original tests and execute an allowlisted selection in a child process."""
import ast
from datetime import datetime, timezone
import json
from pathlib import Path
import subprocess
import sys
import threading
from uuid import uuid4

from scps import require

ROOT = Path(__file__).resolve().parents[1]
GROUPS = {'unit': ['test_unit_'], 'system': ['test_console_recovery', 'test_documentation_workflows'],
          'acceptance': ['test_acceptance_plans']}


def catalogue():
    items = []
    counters = {}
    for path in sorted((ROOT / 'tests').glob('test_*.py')):
        source = path.read_text(encoding='utf-8-sig')
        tree = ast.parse(source)
        group = next((g for g, names in GROUPS.items() if any(path.stem.startswith(n) for n in names)), 'integration')
        for cls in [n for n in tree.body if isinstance(n, ast.ClassDef)]:
            for method in [n for n in cls.body if isinstance(n, ast.FunctionDef) and n.name.startswith('test_')]:
                name = method.name[5:]
                code = None
                if name.startswith('AT_'):
                    _, number, name = name.split('_', 2)
                    code = 'AT-' + number
                items.append({'id': path.stem + '.' + cls.name + '.' + method.name,
                              'title': name.replace('_', ' ').capitalize(), 'code': code,
                              'group': group, 'module': path.name,
                              'source': '\n'.join(source.splitlines()[method.lineno - 1:method.end_lineno])})
    order = ['unit', 'integration', 'system', 'acceptance']
    items.sort(key=lambda x: (order.index(x['group']), x['id']))
    for item in items:
        group = item['group']
        counters[group] = counters.get(group, 0) + 1
        item['code'] = item['code'] or {'unit': 'U', 'integration': 'I', 'system': 'S', 'acceptance': 'AT'}[group] + '-' + str(counters[group]).zfill(2)
    return items


class TestJobs:
    def __init__(self, directory):
        self.root = Path(directory)
        self.root.mkdir(parents=True, exist_ok=True)
        self.items = catalogue()
        self.jobs = {}
        self.lock = threading.Lock()
        # Completed runs remain discoverable after closing and reopening the site.
        for folder in self.root.iterdir():
            if not folder.is_dir() or len(folder.name) != 32 or any(c not in '0123456789abcdef' for c in folder.name):
                continue
            try:
                meta = json.loads((folder / 'job.json').read_text(encoding='utf-8'))
                summary = folder / 'summary.json'
                if summary.exists():
                    meta.update(json.loads(summary.read_text(encoding='utf-8')))
                else:
                    meta.update(status='error', message='The server closed before this run finished. Start a new run.')
                meta['id'] = folder.name
                self.jobs[folder.name] = meta
            except (OSError, ValueError, TypeError):
                continue

    def latest(self):
        return max(self.jobs.values(), key=lambda j: j.get('started', ''), default=None)

    def start(self, ids):
        allowed = {x['id'] for x in self.items}
        require(isinstance(ids, list) and ids and all(isinstance(i, str) and i in allowed for i in ids), 'Select known test cases.')
        ids = list(dict.fromkeys(ids))
        with self.lock:
            require(not any(j['status'] == 'running' for j in self.jobs.values()), 'A test run is already in progress.')
            job_id = uuid4().hex
            folder = self.root / job_id
            folder.mkdir()
            (folder / 'selection.json').write_text(json.dumps(ids), encoding='utf-8')
            job = {'id': job_id, 'status': 'running', 'total': len(ids), 'started': datetime.now(timezone.utc).isoformat()}
            (folder / 'job.json').write_text(json.dumps(job), encoding='utf-8')
            self.jobs[job_id] = job
            threading.Thread(target=self._run, args=(job, folder), daemon=True).start()
            return dict(job)

    def _run(self, job, folder):
        try:
            with (folder / 'worker.log').open('w', encoding='utf-8') as log:
                process = subprocess.run([sys.executable, '-u', '-m', 'webapp.test_worker', str(folder)], cwd=str(ROOT),
                                         stdout=log, stderr=subprocess.STDOUT, timeout=900,
                                         creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
            summary = folder / 'summary.json'
            if summary.exists():
                job.update(json.loads(summary.read_text(encoding='utf-8')))
            else:
                job.update(status='error', message='Test worker stopped. Download the worker log.', exit_code=process.returncode)
        except Exception as e:
            job.update(status='error', message=str(e))

    def get(self, job_id):
        require(job_id in self.jobs, 'Test run was not found.')
        job = dict(self.jobs[job_id])
        events = self.root / job_id / 'events.jsonl'
        job['events'] = []
        if events.exists():
            for line in events.read_text(encoding='utf-8').splitlines():
                try:
                    job['events'].append(json.loads(line))
                except ValueError:
                    pass  # a concurrently written final line will arrive next poll
        return job
