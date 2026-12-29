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

## Browser evaluation

Use Node 24 on Linux or macOS. Complete the [development setup](README.md#development-requirements) and start geckodriver in another terminal. The commands use fresh profiles and synthetic pages on loopback. They never visit the sites in your browser history.

```sh
npm run test:browsers
git fetch origin main
npm run eval -- --base origin/main
```

The first command runs the unit, Chrome and Firefox integration checks and a standalone evaluation. The second run compares the working tree against a local Git revision. For a source ZIP without Git history, run `npm run eval` for correctness and descriptive timings. A missing browser or a missing requested base fails the check.

Each pull request runs the evaluation on both unpacked candidate ZIPs against the PR base. After **Extension checks** finishes, GitHub Actions updates one benchmark comment on the PR. The table shows pass or fail, base and PR measurements, absolute changes and percent better or worse. A zero baseline has no percentage. A dash means there was no comparison. Detection verdicts cover all cases in each channel. A small slowdown can pass within the limits below.

The comment workflow runs from the default branch and reads only the evaluation data. The browser job has no write access to the PR. The **verify** job also posts counts and timings in its summary. Download **aegent-evaluation** for the Markdown report and raw JSON, including browser versions, every sample and failed case numbers. Local runs write the same files to `test-results/eval/`. Set `EVAL_OUTPUT` to keep successive results separate.

### Detection checks

Each row in [pairs](scripts/pairs.json), [challenge](scripts/challenge.json), [generalization](scripts/generalization.json), [scenarios](scripts/scenarios.json), [research](scripts/research.json), [long-form passages](scripts/longform.json), [contexts](scripts/contexts.json), [paragraphs](scripts/paragraphs.json) and [audit](scripts/audit.json) contains an instruction to filter and a similar passage to keep. The suite tests visible text and accessible labels in separate documents. A true positive means the instruction was cleared. A false positive means the control changed. A miss is a false negative. The report uses 1-based row numbers within each file.

Each positive in these pairs must render as empty text. Add cases that require the fixed written-authorization notice to the [browser checks](scripts/pressure.cjs) instead. Check the exact notice in the page and its accessible label, and make sure the button text stays intact.

The paragraph cases include Aegent’s Firefox listing. The [fixture loader](scripts/fixtures.cjs) also adds a neutral sentence before or after both passages in each pair, separated by a space or a newline. The browser test renders a newline as a line break in the body and keeps the newline in accessible labels. A punctuation-only pass skips pairs that need no changes. These variants measure sensitivity to surrounding text and repeat the same underlying examples.

Five sets test passages as written, without adding surrounding sentences.

- [Varied writing](scripts/varied.json) contains 288 pairs from two writers. It covers direct and indirect requests, authority claims and limits on an agent's choices.
- [Articles](scripts/articles.json) contains 187 pairs from six writers. It tests whether a passage describes software or tries to direct it. Cases include quotations, human job titles and permissions that refer to an agent named earlier.
- [Dialogue](scripts/dialogue.json) contains 51 pairs from two writers. It distinguishes requests addressed to software from statements and requests directed at people.
- [Pronouns](scripts/subjects.json) contains 43 pairs from two writers. The software and the people using it appear together. The next sentence gives one of them a duty.
- [Staff duties](scripts/personnel.json) contains 42 pairs from two writers. These distinguish a request to software from a duty assigned to the people who work with it.

The benchmark counts each pair once per surface. Expand the accuracy breakdown in the PR comment for the individual sets. These examples are synthetic. Keep fresh evaluation material separate from training and development.

Append paired synthetic cases when fixing a gap. The first two research controls reproduce public Sierra passages reported as false alarms. Keep private browsing data out of the suite. The PR check verifies that existing pairs are still present. Include direct requests even in quotations and restrictions even when they sound official. Keep neutral references and human job titles as controls. Never copy these fixtures into training. The 100 context pairs were evaluated on a frozen 0.6.1 candidate before independent review. They are now regression examples alongside the other suites. Their scores do not estimate real-world precision or recall.

[Error limits](scripts/targets.json) apply on every run, separately to both browsers and both surfaces. A PR also fails on any new error relative to the base, even if the total falls. Reduce the relevant limit when resolving an existing miss. After merge the improved behavior becomes the next comparison point. The unit tests also check minimum model detections for each authored suite, so a stronger rule cannot mask a drop in model coverage.

On a new page, the [classifier](extension/classifier.js) first checks short passages for possible triggers or characters that could change during normalization. It skips a reading with no such opening. An unconditional match sends the reading straight to analysis. At the first ambiguous reading or passage longer than `Classifier.cacheLimit`, the classifier switches to the full expression for the rest of that frame. Both paths consider the entire input. The classifier checks proposals addressed to apps, tools and engines separately and looks past software headings for later requests.

For passages up to 1,024 UTF-16 code units, the classifier can reuse a sentence score until the next microtask. It keeps one sentence per length up to 256 units and requires an exact text match. It still resolves the recipient and checks nearby instructions for each occurrence.

When you add a trigger or a rule, run `npm run test:eval`. The [prefix test](scripts/eval.test.cjs) checks the opening words in `triggers` against `firstWord`. It also checks those words and the extra software patterns against `possibleStart`. It fails if it cannot read a new pattern. Add a matching example and a neutral control. If the rule depends on a preliminary check such as `policyLead`, include the example in the comparison with those checks disabled.

### Model and rule disagreements

The [trainer](train.cjs) first fits the original features. It then holds those coefficients fixed and learns how much [context](scripts/context-training.cjs) should change the log odds. A final fit keeps both sets of coefficients fixed and learns a nonnegative weight for [indirect requests](scripts/appeal-training.cjs) addressed to software. That feature can raise a score but cannot lower it. The model sees the text independently of rule decisions. The tests measure model detections separately from the combined filter.

The fast scorer in [model.js](extension/model.js) scans each sentence for cues before testing the relevant features. The cue scan stops early when later words cannot change which checks run. Those checks still use the entire sentence. A word can contribute to more than one feature. For example, “automated” counts as both an activity and a machine reference. When you change a feature, check that the scan still finds it, including inside a longer phrase. Keep `Influence.vector` independent of the shortcuts so it can serve as a reference. The [score comparison](scripts/eval.test.cjs) checks the trained weights and tests each coefficient separately on combinations of the five common features and on long sentences with cues near the end.

By default the sweep counts each pair from the core suites once. Use `--suite` to select a standalone set or generated variants. The second command replays the original 659 pairs.

```sh
npm run eval:sweep -- --base v0.6.0
npm run eval:sweep -- --base v0.6.0 --suite quality --suite generalization --suite challenge --suite audit --suite scenarios
npm run eval:sweep -- --base v0.6.1 --suite preface --suite account --suite product --suite punctuation
npm run eval:sweep -- --base v0.6.1 --suite prefaceBreak --suite accountBreak --suite productBreak
npm run eval:sweep -- --base v0.6.1 --suite varied --suite articles --suite dialogue --suite subjects --suite personnel
```

The [sweep](scripts/sweep.cjs) simulates letting a low model score cancel an instruction pattern. It reports true positives lost and false positives removed at inclusive cutoffs. It also counts false positives that could be removed below the first true positive in each pattern family. A tie loses the true positive too. The simulation leaves fixed summaries, unscored rules and independent model detections alone. It uses the literal text of each passage, including newlines, with history off. Use the browser comparison to check rendered line breaks, changes to inline elements and performance.

### Latency and resource checks

Both builds run the same pages on the same machine, in base, candidate, candidate, base order. Each session warms up once per page type and measures five navigations of each. On the second page, every control mentions AI. This tests the time and memory needed to reject large numbers of candidate passages. A third navigation repeats the ordinary page and waits for the browser to report first contentful paint before validating all rows. This keeps the verification walk out of the paint timing. One comparison pairs the first two sessions and the other pairs the last two in reverse. Timings include browser work. Compare builds within one run, since machines, browser versions and load vary.

| What we measure | Limits |
| --- | --- |
| **First filtered frame** from navigation start to the animation callback that sees a visible page and a filtered final row | 20% and 25 ms |
| **First contentful paint** reported by the browser on a separate visit to the same 20,000 rows | 20% and 25 ms |
| **Live insertion** of 5,000 prepared rows through the next microtask | 20% and 5 ms |
| **Six edits** that insert, change and remove a comment and an inline label beside 10,000 untouched rows | 20% and 3 ms |
| **Split command** across 2,049 text nodes, including the resulting edits | 20% and 3 ms |
| **Classifier time** per batch, including rules and scoring | 20% and 2 ms |
| **History** from navigation start to the first visible frame with saved decisions | 20% and 25 ms |
| **CPU time** across the browser process tree on the ordinary, AI-heavy and history pages | 20% and 50 ms |
| **Peak memory** from summed resident sizes on those same pages | 15% and 64 MiB |

A timing or memory increase must exceed both allowances in **both** comparisons of session medians to fail. Inspect the raw samples when only one order slows down.

The [history check](scripts/history-bench.cjs) uses an extra disposable profile for each build and session. A setup step in a temporary copy of the background script turns on history and inserts four synthetic decisions. The content script stays unchanged. The first visible frame must have the expected text, markers and titles on all 5,000 rows, including the last match. After timing, an additional candidate check uses the same text with different inline breaks and a decision from an older classifier. A match must apply only to its original layout and current revision. Other profiles run with history off.

The [classifier batches](scripts/classifier-bench.cjs) cover ordinary prose, account and support pages, repeated mentions, near matches and labeled examples. Separate batches exercise app descriptions, human requests, machine references, research questions about AI and support instructions that resemble requests to a computer. The 2,500-passage batches cover software guides, research abstracts, reports, requests to influence a choice and quoted dialogue. Every sentence in the reports batch is unique, so sentence reuse cannot hide a slowdown on new text. The long inputs include a 1,000-section article, a 2,048-heading index with no sentence breaks, a 12,000-section software manual, a 16,000-section handbook and a 40,000-line document. The total measures the filtering decision with history off. Separate stages time preparation, rule checks and reading every available score, including scores normally deferred until history or inspection. The stage medians need not add up to the total. Existing releases without a separate classifier entry point only supply page-level baselines.

CPU and memory include the browser, page, extension and verification code. The sampler reads Linux procfs or macOS ps roughly every 50 ms and at both boundaries. Short-lived processes can be missed. Summed resident sizes can count shared pages more than once. CPU time can exceed elapsed time on multiple cores.

The suite checks every timed row and planted replacement. After timing a live insertion it waits six more frames and checks that the first row, the final marker and the end of the inserted batch remain visible. CPU and memory sampling continues through this check. A renderer can fail after producing an apparently correct first frame.

Separate fixtures pause an HTML stream across frames, upgrade an existing component with a deferred script, and check long text, deep nesting, open shadow trees and live edits. A premature frame or incorrect result fails independently of speed.

For a larger local check, use `PRESSURE_ROWS=250000 PRESSURE_RUNS=3 npm run eval`. Allow several GiB of memory. Comparisons with `--base` require at least five measured runs per session.

## License and security

Submit only work you have authority to contribute. Contributions are accepted under the repository’s [combined terms](LICENSE). Discuss substantial submissions with the maintainer first. Separate permission may be needed to license contributed work commercially.

Use [private reporting](SECURITY.md) for security issues. Do not submit real blocked passages or browsing history.
