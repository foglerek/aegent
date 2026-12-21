# Contributing to Aegent

## Pull requests

1. Branch from the latest `main`. External contributors can fork the repository and open a PR from their fork. Every change to `main` goes through a PR, including the maintainer’s.
2. Keep the current version unless you are preparing a [release](RELEASING.md). Use a disposable profile and follow the [development setup](README.md#development-requirements).
3. Open a PR with a [conventional title](#pr-titles). Describe the behavior change, how you tested it and any limitations. Use synthetic examples only.
4. Keep the branch up to date, resolve review threads and wait for `verify` and `Conventional title` to pass. A maintainer may need to approve the first CI run from a fork. No formal review approval is required. Only maintainers with write access can merge.
5. Squash merge and keep the PR title as the commit subject. GitHub uses merged PR titles for generated release notes.

## PR titles

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) with a short description of the change.

- `fix(filter): preserve human directory labels`
- `perf: reduce page scan time`
- `feat(history)!: change the saved passage format`
- `chore(release): bump Aegent to 0.6.0`

Pick one lowercase type from `build`, `chore`, `ci`, `docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style` or `test`. An optional scope starts with a lowercase letter or digit and may also contain periods, underscores, slashes and hyphens. Put `!` before the colon for breaking changes. Follow the colon with one space and a nonempty description. Edit the PR title to rerun the check.

## Testing and privacy

Run `npm test` and [the Firefox smoke test](README.md#development-requirements) for runtime changes. For detection changes, follow [the classifier guidance](AGENTS.md#preserve-agent-agency) and add paired synthetic examples for an attempted instruction and similar benign language. Check the visible page and accessibility tree. Keep held-out examples out of training. Regenerate weights with `npm run train` if training inputs or features change. For privacy changes, update the policy and store disclosures.

## License and security

Submit only work you have authority to contribute. Contributions are accepted under the repository’s [combined terms](LICENSE). Discuss substantial submissions with the maintainer first. Separate permission may be needed to license contributed work commercially.

Use [private reporting](SECURITY.md) for security issues. Do not submit real blocked passages or browsing history.
