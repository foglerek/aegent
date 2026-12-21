// Prepare a release PR without committing, tagging or publishing.
const fs = require('node:fs');
const {version} = require('../package.json');
const target = process.argv[2];
const index = ['major','minor','patch'].indexOf(target);
if (index < 0) throw Error('Usage: node scripts/bump.cjs major|minor|patch');
const next = version.split('.').map((n,i) => i < index ? +n : i === index ? +n+1 : 0);
if (next[index] > 65535) throw Error('Version component exceeds 65535');
const bumped = next.join('.');
const files = ['package.json','package-lock.json','extension/manifest.json','README.md','PRIVACY.md'];
const edits = files.map(file => {
  const text = fs.readFileSync(file,'utf8');
  const from = file.endsWith('.json') ? '"version": "' + version + '"' : 'Aegent ' + version;
  const count = file === 'package-lock.json' ? 2 : 1;
  if (text.split(from).length !== count+1) throw Error('Check version references in ' + file);
  return [file,text.replaceAll(from,from.replace(version,bumped))];
});
for (const [file,text] of edits) fs.writeFileSync(file,text);
console.log('Prepared ' + bumped + '. Update CHANGELOG.md and open a release PR.');
