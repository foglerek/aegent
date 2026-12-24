import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import GithubSlugger from 'github-slugger';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const read = file => readFileSync(file, 'utf8');
const { version } = JSON.parse(read('../package.json'));
const repo = 'https://github.com/foglerek/aegent';
const md = new MarkdownIt();
const escape = md.utils.escapeHtml;

const pages = [
  {
    file: 'README.md', slug: 'docs', name: 'User guide',
    intro: 'Install Aegent, inspect blocked passages and manage site settings.',
    icon: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  },
  {
    file: 'PRIVACY.md', slug: 'privacy', name: 'Privacy policy',
    intro: 'See what the extension reads, where it stores data and how to clear it.',
    icon: 'M12 2 3.5 5.5v6Q4 18 12 22q8-4 8.5-10.5v-6L12 2ZM9 12l2 2 4-4',
  },
  {
    file: 'CHANGELOG.md', slug: 'changelog', name: 'Changelog',
    intro: 'Follow new features, fixes and changes across versions.',
    icon: 'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
  },
  {
    file: 'SECURITY.md', slug: 'security', name: 'Security',
    intro: 'Understand the limits of filtering and report a vulnerability privately.',
    icon: 'M5 10h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Zm2 0V7a5 5 0 0 1 10 0v3m-5 4v3',
  },
  {
    file: 'CONTRIBUTING.md', slug: 'contributing', name: 'Contributing',
    intro: 'Check detection accuracy, speed and memory use in both browsers before opening a pull request.',
    icon: 'M5 9a3 3 0 1 0 0-6 3 3 0 1 0 0 6Zm0 0v12m14-6a3 3 0 1 0 0 6 3 3 0 1 0 0-6Zm0 0v-5q0-4-4-4h-4m3-3-3 3 3 3',
  },
  {
    file: 'RELEASING.md', slug: 'releasing', name: 'Release guide',
    intro: 'Prepare a version bump and publish verified browser packages.',
    icon: 'm12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12l9-5m-9 5L3 7m4.5-2.5 9 5',
  },
];

function icon(path) {
  return `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
}
const arrow = icon('M4 12h16m-7-7 7 7-7 7');
const externalArrow = icon('M5 19 19 5M6 5h13v13');

function home() {
  return `<section class="hero">
    <div>
      <a class="version" href="${repo}/releases/latest">GitHub v${escape(version)} · Alpha</a>
      <h1>Block attempts to <br><span>influence your agents.</span></h1>
      <p>Aegent filters web content that tries to steer your browsing agent. It runs locally in Chrome and Firefox.</p>
      <div class="actions">
        <a href="https://chromewebstore.google.com/detail/aegent/ifhjcncalcpkcccilibmmnoohdfibfig">Add to Chrome ${externalArrow}</a>
        <a href="https://addons.mozilla.org/en-US/firefox/addon/aegent/">Add to Firefox ${externalArrow}</a>
      </div>
    </div>
    <div class="illustration" aria-hidden="true"><img src="aegent.svg" alt=""></div>
  </section>
  <section class="library" aria-labelledby="documentation">
    <h2 id="documentation">Documentation</h2>
    <div class="cards">${pages.map(page => `
      <a class="card" href="${page.slug}/">
        ${icon(page.icon)}${arrow}
        <h3>${page.name}</h3>
        <p>${page.intro}</p>
      </a>`).join('')}
    </div>
  </section>`;
}

// Keep document links inside Pages. Code and other project files live on GitHub.
function link(href) {
  if (/^(?:[a-z]+:|#|\/)/i.test(href)) return href;
  const [path, hash = ''] = href.split('#');
  const target = pages.find(page => page.file === path);
  const url = target ? `../${target.slug}/` : `${repo}/${path.endsWith('/') ? 'tree' : 'blob'}/main/${path}`;
  return hash ? `${url}#${hash}` : url;
}

function document(page) {
  const slugger = new GithubSlugger();
  const toc = [];
  // The README's title embeds an image for GitHub. The site has its own masthead.
  const source = read('../' + page.file).replace(/^# <img [^>]+> Aegent$/m, '# User guide');
  const tokens = md.parse(source, {});
  for (const [i, token] of tokens.entries()) {
    if (token.type === 'heading_open') {
      const text = tokens[i + 1].content;
      const id = slugger.slug(text);
      token.attrSet('id', id);
      if (token.tag === 'h2') toc.push(`<a href="#${escape(id)}">${escape(text)}</a>`);
    }
    for (const child of token.children || []) {
      if (child.type === 'link_open') child.attrSet('href', link(child.attrGet('href')));
    }
  }
  return `<div class="layout">
    <aside>
      <nav aria-label="Documentation">${pages.map(item => `
        <a href="../${item.slug}/"${item === page ? ' aria-current="page"' : ''}>${icon(item.icon)}${item.name}</a>`).join('')}
      </nav>
      ${toc.length ? `<nav class="toc" aria-label="On this page"><strong>On this page</strong>${toc.join('')}</nav>` : ''}
    </aside>
    <article>${md.renderer.render(tokens, md.options, {})}</article>
  </div>`;
}

function render(page) {
  const root = page ? '../' : './';
  const title = page ? `${page.name} · Aegent` : 'Aegent · Filter agent-directed text';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${page?.intro ?? 'Aegent filters agent-directed text locally in Chrome and Firefox.'}">
  <link rel="icon" href="${root}aegent.svg">
  <link rel="stylesheet" href="${root}site.css">
</head>
<body>
  <a class="skip" href="#content">Skip to content</a>
  <header><div class="wrap">
    <a class="brand" href="${root}"><img src="${root}aegent.svg" width="34" height="34" alt="">Aegent</a>
    <nav aria-label="Main">
      ${[['docs', 'Docs'], ['privacy', 'Privacy'], ['changelog', 'Changelog']].map(([slug, label]) =>
        `<a href="${root}${slug}/"${page?.slug === slug ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
      <a href="${repo}">GitHub ${externalArrow}</a>
    </nav>
  </div></header>
  <main class="wrap" id="content">${page ? document(page) : home()}</main>
  <footer><div class="wrap">
    <a href="${repo}/blob/main/LICENSE">Apache 2.0 with Commons Clause</a>
    <a href="${root}privacy/">Privacy policy</a>
    <a href="${root}security/">Security</a>
    <a href="${repo}/issues">Support</a>
  </div></footer>
</body>
</html>
`;
}

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');
for (const asset of ['../art/aegent.svg', 'site.css', 'browser.svg']) {
  copyFileSync(asset, 'dist/' + asset.split('/').pop());
}
writeFileSync('dist/index.html', render());
for (const page of pages) {
  mkdirSync('dist/' + page.slug);
  writeFileSync(`dist/${page.slug}/index.html`, render(page));
}
