import json
import unittest
from unittest.mock import patch

import benchmark


class CommentTests(unittest.TestCase):
    def test_changes(self):
        row = benchmark.row
        self.assertIn('✅ Pass | 20.00 | 15.00 | -5.00 (25.0% better)', row('CPU', 20, 15, True))
        self.assertIn('❌ Fail', row('RSS', 100, 150, False))
        self.assertIn('50.0% worse', row('RSS', 100, 150, False))
        self.assertIn('50.0% better', row('TP', 2, 3, True, True))
        self.assertIn('+1.00 (worse)', row('FP', 0, 1, False))
        self.assertIn('Unchanged', row('FP', 0, 0, True))
        self.assertNotIn('%', row('CPU', None, 1, None))
        with self.assertRaises(ValueError):
            row('CPU', 1, float('nan'), True)

    def test_case_regression_despite_net_gain(self):
        counts = {'tp': 4, 'fp': 2, 'fn': 1, 'tn': 3}
        group = dict(base=counts, candidate=dict(counts, tp=5, fn=0), passed=False)
        data = dict(behaviorPassed=True, medians={}, accuracy={'audit': dict(text=group, attribute=group)})
        report = dict(failures=['regressed'], results={'Firefox 162.0': data})
        text = benchmark.render(report)
        self.assertIn('Text TP | ❌ Fail | 4.00 | 5.00 | +1.00 (25.0% better)', text)
        data['medians']['@user'] = {}
        with self.assertRaises(ValueError):
            benchmark.render(report)

    @patch.object(benchmark, 'read_report', side_effect=ValueError())
    @patch.object(benchmark, 'api')
    def test_rerun_and_stale_results(self, api, read):
        repo = dict(id=3, owner=dict(login='owner'))
        run = dict(id=11, head_sha='abcdef0', head_repository=repo, head_branch='feature',
                   pull_requests=[], html_url='https://github.com/example')
        pr = dict(number=7, head=dict(sha='abcdef0', repo=repo))
        fake = dict(id=1, user=dict(login='someone'), body=benchmark.MARKER)
        api.side_effect = [[pr], [[fake]], {}]
        benchmark.publish(run)
        call = api.call_args
        self.assertEqual(call.args[:3], ('issues/7/comments', '-X', 'POST'))
        body = json.loads(call.kwargs['payload'])['body']
        self.assertIn('Incomplete', body)
        bot = dict(id=22, user=dict(login='github-actions[bot]'), body=body)
        api.side_effect = [[pr], [[fake], [bot]], {}]
        benchmark.publish(run)
        self.assertEqual(api.call_args.args[:3], ('issues/comments/22', '-X', 'PATCH'))
        api.side_effect = [[pr], [[bot]], [pr]]
        benchmark.publish(dict(run, id=9))
        benchmark.publish(dict(run, head_sha='stale'))
        self.assertEqual(read.call_count, 2)


if __name__ == '__main__':
    unittest.main()
