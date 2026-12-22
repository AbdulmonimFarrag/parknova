"""Isolated real unittest execution with live JSON events and JUnit export."""
from datetime import datetime, timezone
import io
import json
from pathlib import Path
import sys
import time
import unittest
from setup_program import ensure_dependencies
from webapp.testing import catalogue


def main(folder):
    ensure_dependencies()
    root = Path(__file__).resolve().parents[1]
    sys.path.insert(0, str(root / 'tests'))
    ids = json.loads((folder / 'selection.json').read_text(encoding='utf-8'))
    allowed = {i['id'] for i in catalogue()}
    if not ids or not set(ids) <= allowed:
        raise ValueError('Unknown test selection.')
    cases = [unittest.defaultTestLoader.loadTestsFromName(i) for i in ids]
    suite = unittest.TestSuite(cases)
    stream = io.StringIO()
    events = (folder / 'events.jsonl').open('a', encoding='utf-8', buffering=1)

    class Result(unittest.TextTestResult):
        def emit(self, test, status, detail=''):
            events.write(json.dumps({'id': test.id(), 'status': status, 'detail': detail,
                                     'time': datetime.now(timezone.utc).isoformat()}) + '\n')

        def startTest(self, test):
            self.started = time.perf_counter()
            self.emit(test, 'running')
            super().startTest(test)

        def addSuccess(self, test):
            super().addSuccess(test)
            self.emit(test, 'passed')

        def addFailure(self, test, err):
            super().addFailure(test, err)
            self.emit(test, 'failed', self._exc_info_to_string(err, test))

        def addError(self, test, err):
            super().addError(test, err)
            self.emit(test, 'error', self._exc_info_to_string(err, test))

        def addSkip(self, test, reason):
            super().addSkip(test, reason)
            self.emit(test, 'skipped', reason)

        def addExpectedFailure(self, test, err):
            super().addExpectedFailure(test, err)
            self.emit(test, 'expected_failure', self._exc_info_to_string(err, test))

        def addUnexpectedSuccess(self, test):
            super().addUnexpectedSuccess(test)
            self.emit(test, 'failed', 'Unexpected success')

        def addSubTest(self, test, subtest, err):
            super().addSubTest(test, subtest, err)
            if err:
                self.emit(test, 'failed', self._exc_info_to_string(err, test))

    start = time.perf_counter()
    result = unittest.TextTestRunner(stream=stream, verbosity=2, resultclass=Result, buffer=True).run(suite)
    elapsed = time.perf_counter() - start
    from run_automated_tests import test_cases, write_junit_report
    flat = [t for c in cases for t in test_cases(c) if t is not None]
    # TestSuite removes completed cases. Reload identities solely for report metadata.
    flat = [t for i in ids for t in test_cases(unittest.defaultTestLoader.loadTestsFromName(i))]
    write_junit_report(folder / 'junit.xml', flat, result, elapsed, 'web-selection')
    summary = {'status': 'passed' if result.wasSuccessful() else 'failed', 'tests': result.testsRun,
               'failures': len(result.failures), 'errors': len(result.errors), 'skipped': len(result.skipped),
               'duration': round(elapsed, 3), 'finished': datetime.now(timezone.utc).isoformat()}
    header = 'SMART CAMPUS PARKING | WEBSITE TEST RUN\n' + '=' * 72 + '\n'
    (folder / 'result.txt').write_text(header + json.dumps(summary, indent=2) + '\n\n' + stream.getvalue(), encoding='utf-8')
    (folder / 'summary.json').write_text(json.dumps(summary), encoding='utf-8')
    events.close()
    return 0 if result.wasSuccessful() else 1


if __name__ == '__main__':
    raise SystemExit(main(Path(sys.argv[1]).resolve()))
