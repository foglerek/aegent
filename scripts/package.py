"""Build store and reviewer archives from an explicit allowlist. Python 3.9+."""
import hashlib
import json
import sys
from pathlib import Path
from zipfile import ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
out = root / 'dist'
out.mkdir(exist_ok=True)
manifest = json.loads((root / 'extension/manifest.json').read_text())
version = manifest['version']
assert version == json.loads((root / 'package.json').read_text())['version']
files = ['manifest.json','early.js','allowlist.html','allowlist.js','popup.html','popup.js','popup.css','inspect.html','inspect.js','corpus.html','corpus.css','corpus.js','db.js','filter.js',
         'model.js','classifier.js','weights.js','worker.js', *manifest['icons'].values(), *manifest['action']['default_icon'].values()]
runtime = {name: (root / 'extension' / name).read_bytes() for name in files}
docs = ['LICENSE','PRIVACY.md','README.md','CHANGELOG.md','SECURITY.md','CONTRIBUTING.md',
        'AGENTS.md','art/aegent.svg','art/toolbar.svg','art/render.cjs','train.cjs',
        'scripts/context-training.cjs','scripts/appeal-training.cjs',
        'package.json','package-lock.json','test.cjs','integration.cjs','firefox.cjs',
        'examples.txt','holdout.txt','scripts/gecko.cjs','scripts/history-layout.cjs','scripts/pressure.cjs','scripts/pairs.json',
        'scripts/research.json','scripts/scenarios.json','scripts/longform.json','scripts/contexts.json',
        'scripts/audit.json','scripts/paragraphs.json','scripts/varied.json','scripts/articles.json','scripts/dialogue.json','scripts/subjects.json','scripts/personnel.json',
        'scripts/fixtures.cjs','scripts/challenge.json','scripts/generalization.json',
        'scripts/classifier-bench.cjs','scripts/history-bench.cjs','scripts/eval.cjs','scripts/eval.test.cjs',
        'scripts/gates.cjs','scripts/sweep.cjs','scripts/resources.cjs','scripts/targets.json',
        'scripts/package.py','scripts/firefox.json','store/README.md','store/demo.html','store/markers.html']
checks = []

def archive(label, data):
    path = out / f'aegent-{version}-{label}.zip'
    with ZipFile(path, 'w') as z:
        for name, content in sorted(data.items()):
            z.writestr(ZipInfo(name), content)
    with ZipFile(path) as z:
        assert z.testzip() is None
    checks.append(hashlib.sha256(path.read_bytes()).hexdigest() + '  ' + path.name)

def firefox_dev(data):
    # Firefox blocks symlinks to sources outside the extension directory.
    directory = root / 'firefox'
    for name, content in data.items():
        path = directory / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
    print(directory / 'manifest.json')

dev = sys.argv[1:] == ['--firefox-dev']
for target in ('chrome', 'firefox'):
    if dev and target != 'firefox':
        continue
    config = json.loads(runtime['manifest.json'])
    if 'scripts' in config['background'] or 'browser_specific_settings' in config:
        raise ValueError('Keep Firefox-only keys in scripts/firefox.json')
    if target == 'firefox':
        del config['minimum_chrome_version']
        config.update(json.loads((root / 'scripts/firefox.json').read_text()))
    data = {**runtime, 'manifest.json':(json.dumps(config, indent=2)+'\n').encode(),
            'LICENSE.txt':(root / 'LICENSE').read_bytes()}
    if target == 'firefox' and (dev or (root / 'firefox').is_dir()):
        firefox_dev(data)
    if dev:
        sys.exit(0)
    archive(target, data)
archive('source', {**{'extension/'+k:v for k,v in runtime.items()},
                   **{name:(root / name).read_bytes() for name in docs}})
(out / 'SHA256SUMS').write_text('\n'.join(checks)+'\n')
print(*checks, sep='\n')
