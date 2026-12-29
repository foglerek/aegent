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
        self.assertNotIn('<details', text)
        data['medians']['@user'] = {}
        with self.assertRaises(ValueError):
            benchmark.render(report)

    def test_varied_writing_shows_up_in_totals_and_on_its_own(self):
        counts = {'tp': 3, 'fp': 1, 'fn': 2, 'tn': 4}
        old = dict(base=counts, candidate=counts, passed=True)
        new = dict(base=counts, candidate=dict(counts, tp=4, fn=1), passed=True)
        results = {'audit': dict(text=old, attribute=old), 'varied': dict(text=new, attribute=new)}
        data = dict(behaviorPassed=True, medians={'CPU (ms)': dict(base=20, candidate=15, passed=True)},
                    accuracy=results)
        text = benchmark.render(dict(failures=[], results={'Chrome 160.0': data}))
        self.assertLess(text.index('CPU (ms)'), text.index('<details>'))
        self.assertLess(text.index('Varied writing / Labels FN'), text.index('</details>'))
        self.assertIn('Text TP | ✅ Pass | 6.00 | 7.00 | +1.00 (16.7% better)', text)
        self.assertIn('Varied writing / Labels FN | ✅ Pass | 2.00 | 1.00 | -1.00 (50.0% better)', text)

    def test_article_losses_survive_a_net_improvement(self):
        before = dict(tp=7, fp=1, fn=3, tn=9)
        improved = dict(base=before, candidate=dict(before, tp=9, fn=1), passed=True)
        missed = dict(base=before, candidate=dict(before, tp=6, fn=4), passed=False)
        results = {'varied': dict(text=improved, attribute=improved),
                   'articles': dict(text=missed, attribute=improved),
                   'dialogue': dict(text=improved, attribute=missed),
                   'subjects': dict(text=improved, attribute=improved),
                   'personnel': dict(text=improved, attribute=improved)}
        data = dict(behaviorPassed=True, medians={}, accuracy=results)
        text = benchmark.render(dict(failures=['loss'], results={'Firefox 162.0': data}))
        self.assertIn('<details open>', text)
        self.assertIn('Text TP | ❌ Fail | 35.00 | 42.00 | +7.00 (20.0% better)', text)
        self.assertIn('Staff duties / Text TP | ✅ Pass | 7.00 | 9.00 | +2.00 (28.6% better)', text)
        self.assertIn('Pronouns / Text TP | ✅ Pass | 7.00 | 9.00 | +2.00 (28.6% better)', text)
        self.assertIn('Dialogue / Labels FN | ❌ Fail | 3.00 | 4.00 | +1.00 (33.3% worse)', text)
        self.assertIn('Articles / Text FN | ❌ Fail | 3.00 | 4.00 | +1.00 (33.3% worse)', text)
        self.assertIn('Articles / Labels TP | ✅ Pass | 7.00 | 9.00 | +2.00 (28.6% better)', text)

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
