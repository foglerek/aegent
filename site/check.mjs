import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'parse5';

// Resolve URLs under the project path so root-relative links fail locally too.
const root = new URL('https://foglerek.github.io/aegent/');
const files = new Map();
const links = [];
for (const file of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue;
  const path = file.parentPath + '/' + file.name;
  const url = new URL(path.slice('dist/'.length).replace(/index\.html$/, ''), root);
  const ids = new Set();
  files.set(url.pathname, ids);
  if (!path.endsWith('.html')) continue;

  let headings = 0;
  function visit(node) {
    if (node.tagName === 'h1') headings++;
    for (const { name, value } of node.attrs || []) {
      if (name === 'id') {
        assert(!ids.has(value), `Duplicate id "${value}" in ${path}`);
        ids.add(value);
      }
      if (name === 'src' || name === 'href') {
        const link = new URL(value, url);
        if (link.origin === root.origin) links.push([path, link]);
      }
    }
    node.childNodes?.forEach(visit);
  }
  visit(parse(readFileSync(path, 'utf8'), { onParseError: error => assert.fail(`${path}: ${error.code}`) }));
  assert.equal(headings, 1, `Expected one h1 in ${path}`);
}

for (const [path, link] of links) {
  const ids = files.get(link.pathname);
  assert(ids && (!link.hash || ids.has(decodeURIComponent(link.hash.slice(1)))), `Broken link in ${path}: ${link}`);
}
console.log(`Checked ${links.length} local links and assets.`);
