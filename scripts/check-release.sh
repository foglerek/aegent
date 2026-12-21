#!/usr/bin/env bash
# Check exactly what a reviewer can rebuild from the downloadable source.
set -euo pipefail
version=$(node -p 'require("./package.json").version')
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Expected a three-part release version"; exit 1; }
node - <<'NODE'
const assert = require('node:assert/strict');
const {version} = require('./package.json');
const lock = require('./package-lock.json');
for (const actual of [lock.version, lock.packages[''].version, require('./extension/manifest.json').version]) {
  assert.equal(actual, version, 'Manifest, package and lockfile versions must agree');
}
NODE

scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
(cd dist && sha256sum -c SHA256SUMS)
unzip -q "dist/aegent-$version-source.zip" -d "$scratch"
(
  cd "$scratch"
  npm ci --ignore-scripts
  npm run train
  npm run package
)
for target in chrome firefox source; do
  file="aegent-$version-$target.zip"
  cmp "dist/$file" "$scratch/dist/$file"
  echo "Reproduced $file"
done
