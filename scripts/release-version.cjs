// An unchanged version is an ordinary PR. Reject downgrades before merge.
const {version} = require('../package.json');
const assert = require('node:assert/strict');
const {appendFileSync} = require('node:fs');
function parts(value) {
  assert.match(value, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  const numbers = value.split('.').map(Number);
  assert(numbers.every(n => n <= 65535) && numbers.some(Boolean), 'Invalid extension version');
  return numbers;
}
const base = process.argv[2];
const old = parts(base);
const current = parts(version);
const change = current.findIndex((n,i) => n !== old[i]);
if (change !== -1) {
  assert(current[change] > old[change], 'Version must increase relative to the base');
  console.log('Release candidate v' + version);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'version=' + version + '\n');
} else {
  console.log('Version unchanged. No release.');
}
