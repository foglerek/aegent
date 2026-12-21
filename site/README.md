# Aegent website

The [public site](https://foglerek.github.io/aegent/) uses the Markdown files at the repository root. Edit those files to change the published documents. To add a document, include it in the `pages` list in `site/build.mjs` and the path filter in [the workflow](../.github/workflows/pages.yml).

## Preview

From the repository root with Node 24, npm and Python 3 installed, run

```sh
npm ci --prefix site --ignore-scripts
npm test --prefix site
python3 -m http.server 8000 --bind 127.0.0.1 --directory site/dist
```

Open [the preview](http://127.0.0.1:8000/). Run the test command again after edits to rebuild and check local links, heading anchors and assets. Only generated files in `site/dist/` are published.

## Publishing

Relevant pull requests build and check the site without deploying. Merges to `main` also compare a sorted SHA-256 list of the generated files with the [published list](https://foglerek.github.io/aegent/files.sha256). A missing list triggers the first publish. Identical output skips both upload and deployment.

GitHub Pages uses GitHub Actions and the `github-pages` environment allows deployments from `main`. No personal token or extension version bump is needed. For a transient failure, rerun the latest applicable [Documentation workflow](https://github.com/foglerek/aegent/actions/workflows/pages.yml).
