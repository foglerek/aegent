# Releasing Aegent

Ordinary pull requests keep the current version. When ready to ship, create a release branch from the latest main and run one of these commands from the repository root.

- `node scripts/bump.cjs patch` for a fix
- `node scripts/bump.cjs minor` for a feature
- `node scripts/bump.cjs major` for a breaking change

The helper updates package.json, package-lock.json, the Chrome manifest, README and privacy policy. Firefox inherits the version during packaging. Write a CHANGELOG.md entry, review the diff and open a PR. Use a [Conventional Commit title](CONTRIBUTING.md#pr-titles) such as `chore(release): bump Aegent to 0.6.0`. GitHub generates release notes from merged PR titles. Leave tag creation to CI.

**Merging a version increase authorizes a public GitHub Release.** The required verify job builds and exercises both browser packages and rebuilds the archives from the reviewer source. The release job runs only on a successful push to main in foglerek/aegent with a version increase. It downloads the same run’s candidate, checks SHA256SUMS and publishes a vX.Y.Z tag at the tested commit with generated notes, both browser ZIPs, the source ZIP and checksums. It never runs on PRs, tags or unchanged versions.

If a run fails, inspect its logs and the Releases page. Retry transient failures on the same commit. Existing releases are left untouched. If a tag already exists without a release, verify its target before recovering manually. A later ordinary merge does not replay a missed release.

Chrome Web Store and Firefox Add-ons are separate manual submissions. Use the matching files from the [GitHub Release](https://github.com/foglerek/aegent/releases) and follow the [store guide](store/README.md).
