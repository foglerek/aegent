"""Build store and reviewer archives from an explicit allowlist. Python 3.9+."""
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
out = root / 'dist'
out.mkdir(exist_ok=True)
manifest = json.loads((root / 'extension/manifest.json').read_text())
version = manifest['version']
assert version == json.loads((root / 'package.json').read_text())['version']
files = ['manifest.json','corpus.html','corpus.css','corpus.js','db.js','filter.js',
         'model.js','weights.js','worker.js', *manifest['icons'].values(), *manifest['action']['default_icon'].values()]
runtime = {name: (root / 'extension' / name).read_bytes() for name in files}
docs = ['LICENSE','PRIVACY.md','README.md','CHANGELOG.md','SECURITY.md','CONTRIBUTING.md',
        'AGENTS.md','art/aegent.svg','art/toolbar.svg','art/render.cjs','train.cjs',
        'package.json','package-lock.json','test.cjs','integration.cjs','firefox.cjs',
        'examples.txt','holdout.txt','scripts/package.py','store/README.md','store/demo.html']
checks = []

def archive(label, data):
    path = out / f'aegent-{version}-{label}.zip'
    with ZipFile(path, 'w') as z:
        for name, content in sorted(data.items()):
            z.writestr(ZipInfo(name), content)
    with ZipFile(path) as z:
        assert z.testzip() is None
    checks.append(hashlib.sha256(path.read_bytes()).hexdigest() + '  ' + path.name)

for target in ('chrome', 'firefox'):
    config = json.loads(runtime['manifest.json'])
    if target == 'chrome':
        del config['browser_specific_settings'], config['background']['scripts']
    else:
        del config['minimum_chrome_version'], config['background']['service_worker']
    archive(target, {**runtime, 'manifest.json':json.dumps(config, indent=2)+'\n',
                     'LICENSE.txt':(root / 'LICENSE').read_bytes()})
archive('source', {**{'extension/'+k:v for k,v in runtime.items()},
                   **{name:(root / name).read_bytes() for name in docs}})
(out / 'SHA256SUMS').write_text('\n'.join(checks)+'\n')
print(*checks, sep='\n')
