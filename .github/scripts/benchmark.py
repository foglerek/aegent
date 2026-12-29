"""Publish only bounded, validated measurements from the read-only PR job."""
import io
import json
import os
import re
import subprocess
import zipfile
from pathlib import Path

MARKER = '<!-- aegent-benchmark -->'
LIMIT = 2_000_000


def number(value):
    if type(value) not in (int, float) or not 0 <= value <= 10**12:
        raise ValueError('Invalid measurement')
    return value


def row(label, base, current, passed, higher=False):
    number(current)
    verdict = {True: '✅ Pass', False: '❌ Fail', None: '—'}[passed]
    change = '—'
    if base is not None:
        delta = current - number(base)
        if round(delta, 2) == 0:
            change = 'Unchanged'
        else:
            direction = 'better' if (delta > 0) == higher else 'worse'
            percent = f'{abs(delta / base):.1%} ' if base else ''
            change = f'{delta:+,.2f} ({percent}{direction})'
    before = '—' if base is None else f'{base:,.2f}'
    return f'| {label} | {verdict} | {before} | {current:,.2f} | {change} |'


def accuracy_rows(suites, prefix=''):
    for channel, label in [('text', 'Text'), ('attribute', 'Labels')]:
        groups = [item[channel] for item in suites]
        for metric in ('tp', 'fp', 'fn', 'tn'):
            base, current = [sum(number(g[key][metric]) for g in groups)
                             for key in ('base', 'candidate')]
            yield row(prefix+label+' '+metric.upper(), base, current,
                      all(g['passed'] for g in groups), metric in ('tp', 'tn'))


def render(report):
    header = ['| Metric | Result | Base | PR | Change |', '|---|---|---:|---:|---:|']
    lines = ['**❌ Fail**' if report['failures'] else '**✅ Pass**']
    for browser, data in report['results'].items():
        if not re.fullmatch(r'(Chrome|Firefox) [0-9.]{1,32}', browser):
            raise ValueError('Invalid browser')
        behavior = '✅ Pass' if data['behaviorPassed'] else '❌ Fail'
        lines += ['', f'### {browser}', '', f'First display and live edits · {behavior}', '', *header]
        suites = data['accuracy']
        lines.extend(accuracy_rows(suites.values()))
        for label, values in data['medians'].items():
            if not re.fullmatch(r'[A-Za-z0-9 ,()/]{1,80}', label):
                raise ValueError('Invalid metric')
            lines.append(row(label, values['base'], values['candidate'], values['passed']))
        details = []
        passed = True
        for key, title in [('varied', 'Varied writing'), ('articles', 'Articles'), ('dialogue', 'Dialogue'), ('subjects', 'Pronouns'), ('personnel', 'Staff duties')]:
            if key in suites:
                details.extend(accuracy_rows([suites[key]], title+' / '))
                passed &= all(suites[key][channel]['passed'] for channel in ('text', 'attribute'))
        if details:
            lines += ['', '<details>' if passed else '<details open>',
                      '<summary>Accuracy by writing sample</summary>', '', *header, *details, '', '</details>']
    lines += ['', 'The totals include the standalone sets. A new case failure can outweigh a net gain. '
              'Timing and memory use medians. Only increases above both limits in both orders fail. '
              'Percentages use the base value.']
    body = '\n'.join(lines)
    if len(body) > 50000:
        raise ValueError('Report too large')
    return body


def api(path, *args, payload=None):
    result = subprocess.check_output(['gh', 'api', 'repos/'+os.environ['GITHUB_REPOSITORY']+'/'+path,
                                      *args], input=payload)
    return json.loads(result)


def read_report(run_id):
    artifacts = api(f'actions/runs/{run_id}/artifacts?name=aegent-evaluation')['artifacts']
    if not artifacts or artifacts[0]['size_in_bytes'] > LIMIT:
        raise ValueError('Missing or oversized artifact')
    artifact = artifacts[0]['id']
    data = subprocess.check_output(['gh', 'api', 'repos/'+os.environ['GITHUB_REPOSITORY']+
                                    f'/actions/artifacts/{artifact}/zip'])
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        with archive.open('metrics.json') as stream:
            raw = stream.read(LIMIT+1)
            if len(raw) > LIMIT:
                raise ValueError('Oversized report')
            return json.loads(raw)


def publish(run):
    sha = run['head_sha']
    repo = run['head_repository']
    if not repo:
        return
    head = repo['owner']['login']+':'+run['head_branch']
    pulls = api('pulls', '-X', 'GET', '-f', 'state=open', '-f', 'head='+head)
    for pr in pulls:
        if pr['head']['sha'] != sha or pr['head']['repo']['id'] != repo['id']:
            continue
        if run['pull_requests'] and not any(p['number']==pr['number'] for p in run['pull_requests']):
            continue
        target = f"issues/{pr['number']}/comments"
        pages = api(target+'?per_page=100', '--paginate', '--slurp')
        old = next((c for page in pages for c in page if c['user']['login']=='github-actions[bot]'
                    and c['body'].startswith(MARKER)), None)
        if old:
            prior = re.search(r'<!-- run (\d+) -->', old['body'])
            if prior and int(prior[1]) > run['id']:
                continue
        try:
            report = read_report(run['id'])
            summary = render(report)
        except (KeyError, ValueError, TypeError, zipfile.BadZipFile, subprocess.CalledProcessError):
            summary = '**❌ Incomplete** · No usable benchmark report. See the check logs.'
        body = (f"{MARKER}\n<!-- run {run['id']} -->\n## Browser benchmarks\n\n"
                f"[`{sha[:7]}`]({run['html_url']}) · {summary}")
        if old:
            target = f"issues/comments/{old['id']}"
        api(target, '-X', 'PATCH' if old else 'POST', '--input', '-',
            payload=json.dumps({'body': body}).encode())


if __name__ == '__main__':
    publish(json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text())['workflow_run'])
