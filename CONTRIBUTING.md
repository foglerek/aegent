# Contributing to Aegent

Read [AGENTS.md](AGENTS.md) and the [license](LICENSE) first. Use a disposable test profile. Follow [the development setup](README.md#development-requirements), run both browser suites and include the results in your pull request.

For detection changes, add paired synthetic cases for an attempted instruction and similar benign language. Check the visible page and accessibility tree. Keep held-out examples out of training. Regenerate weights with `npm run train` if training inputs or features change. For privacy changes, update the policy and store disclosures.

Submit only work you have authority to contribute. Contributions are accepted under the repository’s combined terms. Discuss substantial submissions with the maintainer first. Separate permission may be needed to license contributed work commercially.

Use [private reporting](SECURITY.md) for security issues. Do not submit real blocked passages or browsing history.
