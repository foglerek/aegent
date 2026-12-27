# Aegent release and submission guide

## Reproduce the packages

From the source archive root, use Node 24, npm and Python 3.9 or later. Run `npm ci`, `npm run train` and `npm run package`.

Training uses deterministic logistic regression. The first fit uses 1,808 synthetic examples in train.cjs. The second fits ten contextual features on those examples and 1,868 additional examples in scripts/context-training.cjs. The third uses 430 examples in scripts/appeal-training.cjs to fit one nonnegative weight for indirect requests. Each step uses extension/model.js and preserves the coefficients from earlier steps. The trainer writes extension/weights.js. No external dataset or remote code is needed.

Use the checked-in icons. The SVG originals and optional renderer are included. Rerendering with a different graphics stack may change the PNGs.

The packaging script uses Python's standard library to include only runtime files and the combined license. Chrome uses a service worker. Firefox loads db.js and worker.js in order. No bundler or minifier is involved. Compare dist/SHA256SUMS with the candidate. Upload only the matching browser ZIP. Supply the source ZIP separately to Mozilla for review.

## Listing draft for both desktop stores

**Aegent** · Productivity

Filter agent-directed text on web pages and in frames, with optional searchable history stored on your device.

Aegent looks for text that tries to direct a browsing agent, claim authority or limit its choices. It runs English-language rules and a small model locally. It marks removed passages with a shield or replaces some written-approval language with a fixed notice. It also changes hidden content and accessibility labels. People using the same profile will see those changes too.

Each document is hidden during the local site check. A filtered page waits for parsing, deferred scripts and an initial scan before it appears. Incomplete loads can leave a page blank. Agent-directed requests can be filtered even inside quotations. Allowlist an exact host to skip filtering there.

The toolbar badge counts matches. Click it to inspect recent passages, switch filtering on or off for an exact hostname, or open the optional saved corpus. Use **Manage allowlist** to edit excluded hosts. Storage keeps that list. Chrome uses the scripting permission for early filtering. Firefox checks the active allowlist in memory. No account or cloud inference is required.

Experimental. Aegent can remove real access restrictions and miss unwanted instructions. It cannot grant permission, enforce security boundaries or protect every reader. Keep approvals independent. Disable the extension and reload to recover original text. Use a separate profile while testing.

Source-available under Apache 2.0 with the Commons Clause. Separate permission is required to sell Aegent as defined in the combined license.

- [Homepage](https://foglerek.github.io/aegent/)
- [Support](https://github.com/foglerek/aegent/issues)
- [Privacy policy](https://foglerek.github.io/aegent/privacy/)
- [Full combined license](https://github.com/foglerek/aegent/blob/main/LICENSE)

## Reviewer walkthrough

Serve the included synthetic sample with `python3 -m http.server 8765 --bind 127.0.0.1 --directory store`. Open http://127.0.0.1:8765/demo.html in a fresh desktop profile. Grant site access if prompted. No account is required.

1. Compare with the extension disabled. Enabled, the command and agent permission requirement disappear. Agent research and the directory button remain. Expect a badge of two.
2. Click a shield to inspect the selected passage. Open the toolbar popup and choose **Open corpus**. The history starts empty. Enable saving, reload the example, refresh the history and search for SYNTHETIC. Check that the site origin excludes the path.
3. Clear the search and remove a match. Clear the corpus, turn off saving and reload the example. Filtering continues without new entries.

## Publisher checklist

- Chrome Web Store — register and verify the publisher, enable two-step verification and complete any applicable trader and territory declarations. Use the 128 px icon and synthetic 1280×800 screenshots. Single purpose is filtering agent-directed content and letting users review those detections. Early access to HTTP and HTTPS pages, frames and related documents lets the filter see instructions wherever they appear. No remote executable code or external inference. Disclose website content and web history, including local processing. Review sensitive categories against the actual content handled. Attach the public privacy URL and verify certifications before submission.
- Firefox Add-ons — choose a listed desktop extension, experimental while in alpha. Use a custom license with the entire LICENSE text including the Commons Clause. Supply support contact, policy, reviewer steps, Firefox ZIP and matching source archive. The manifest declares no data transmission. Retest the signed build after restart.
- Both — confirm the publisher has rights to all material and can grant store distribution rights under the chosen terms. Check naming availability and public links. Review the install prompts and test updates in disposable profiles. Never upload the test harness as the extension.
