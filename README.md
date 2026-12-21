# <img src="extension/icons/64.png" width="48" alt=""> Aegent

*Block attempts to influence your agents.*

**Alpha · Chrome and Firefox · Manifest V3 · English**

Aegent filters text that tries to influence a browsing agent. It combines built-in rules, a small on-device classifier and a searchable history of blocked passages. Both browsers display this build as **Aegent 0.5.3**.

**Use a test profile.** The filter can remove legitimate text, including access restrictions. It can also miss instructions or run too late for a particular reader. Keep action approvals and permission checks independent of page filtering.

## License and support

Aegent is source-available under [Apache 2.0 with the Commons Clause v1.0](LICENSE). The combined terms apply to the project, including bundled weights and artwork. Internal use and modification are allowed under those terms. Selling Aegent or a product or service deriving substantially or entirely from its functionality requires separate permission. For licensing inquiries, [contact the maintainer](https://github.com/foglerek/aegent/issues/new) without confidential details.

[Website](https://foglerek.github.io/aegent/) · [Privacy policy](PRIVACY.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changes](CHANGELOG.md) · [Packaging](store/README.md)

## Install

Chrome loads the [extension](extension/) directory directly. Firefox uses the same code with a generated Firefox manifest. Use the profile your browsing agent uses. Separate profiles and embedded browsers do not inherit the extension.

### Chrome 121 or later

1. Clone this repository or extract a source archive to a stable directory.
2. In the profile used for browsing, open `chrome://extensions` and turn on **Developer mode**.
3. Select **Load unpacked** and choose the [extension](extension/) directory containing `manifest.json`.
4. Pin **Aegent** and reload the pages you want to test.

### Firefox 142+ (temporary installation)

1. Run `npm run firefox` from the repository root (Python 3.9+). This generates the unpacked development folder.
2. Open `about:debugging#/runtime/this-firefox` in desktop Firefox.
3. Click **Load Temporary Add-on…** and select `firefox/manifest.json`. For a downloaded release you can select the Firefox ZIP instead.
4. Refresh the tabs you want to test. Check site permissions in `about:addons` if needed.

Edit files in `extension/`. After source changes run `npm run firefox`, click **Reload** on Aegent’s debugging card and refresh the page. Once the folder exists, `npm run package` also updates it. The folder is generated and edits inside it will be overwritten.

Firefox removes [temporary add-ons](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/) on restart. Select the same `firefox/manifest.json` again after restarting. A persistent installation in standard Firefox requires a Mozilla-signed build.

### Usage

Click an inline shield or focus it and press Enter or Space. Aegent opens the selected passage in an extension tab with its source origin, rule and available model score. The original page stays filtered. Comments and attributes have no inline marker.

Click the toolbar icon for page controls. **Inspect blocked passages** shows up to 100 recent matches per frame, even with history off. Each excerpt is limited to 32,000 UTF-16 units. Older shields can outlast their excerpts. Close the inspection tab when finished. Private tabs skip inspection and history.

**The site switch reloads the current tab immediately.** Save any edits before switching. Aegent remembers the exact hostname until you change it again. The setting covers embedded frames. Reload other open tabs to apply it there.

Choose **Manage allowlist** in the toolbar popup or corpus to add and remove sites. Switching filtering off adds the hostname to this same list. Switching on removes it. An entry for `example.com` leaves `docs.example.com` filtered. Settings page edits apply on the next page load.

Chrome uses the scripting permission to register an early start signal on filtered sites. Firefox checks the background allowlist before scanning, so a reader may see text while that check is pending. Changes take effect in memory and are saved in order in the background. Closing the browser before a write finishes can lose the latest change. On allowlisted sites, the extension checks the hostname and serves toolbar controls without starting the page scanner.

The badge counts blocked occurrences including frames. A blank badge means zero, `OFF` means filtering is disabled for this site and `!` indicates an error. Re-rendered text can count again. Choose **Open corpus** to enable optional history, search by text, rule or site, or remove entries. Use **Refresh** for new records.

History groups revisions when they share a first-seen origin, detection source, rule and a complete opening of at least 120 characters covering 70% or more of each passage. Only the final sentence can differ. The latest version appears first unless a search matches an older version. Expand the card to inspect the other versions or remove them individually. Each version still has its own exact cache key and counts toward the storage limit. Grouping never makes a new sentence inherit a block.

After updating the source, click **Reload** in the browser’s extension management or debugging page and refresh the page. To recover hidden text, disable the extension and reload after saving your work.

Filtering changes what people and assistive technologies see. Aegent intentionally detects attempts to constrain an agent, including official-looking site restrictions. It can remove “AI agents must obtain permission before accessing this service.” Its removal never gives permission. Ordinary descriptions such as “Agent research” should remain visible.

## Test the inline shields

Run `python3 -m http.server 8765 --bind 127.0.0.1 --directory store` from the repository root and open the [test page](http://127.0.0.1:8765/markers.html) in a browser with Aegent loaded. The [page](store/markers.html) uses three passages from AGENTS.md. Expect a shield in the paragraph, the quote and the middle list item. Click a shield to inspect its passage. Click **Test replacement** to add a fourth shield, then **Restore line** to remove it.

## How a decision is made

1. [filter.js](extension/filter.js) groups DOM text, including inline fragments, and checks selected attributes and comments. It evaluates built-in patterns and looks for candidate terms such as *AI*, *agent*, *artificial intelligence*, *LLM*, *bot* and named assistants.
2. For a new qualifying passage, the content script calls `Influence.predict()` in [model.js](extension/model.js). This is synchronous JavaScript. It computes binary language features, multiplies them by [bundled weights](extension/weights.js) and applies a logistic function. There is no remote model call or access token.
3. A built-in match is labeled **Initial**. Otherwise a score of **0.90 or higher** produces a **Detected** block. Both paths may show a score. One classifier evaluates attempts to redirect, assert authority or prevent action regardless of apparent source. Scores are uncalibrated and cannot establish malicious intent. The separate written-authorization rule replaces matching wording with a fixed summary. Other matches have their original text cleared.
4. Runtime messages go to the [background script](extension/worker.js), which runs in a Chrome service worker or a Firefox background page, for badge updates, storage and matching against prior blocks. With history enabled, below-threshold candidates can still match a saved passage asynchronously. Repeated hits retain their original source and score. The corpus does not retrain the classifier.

## Privacy and limits

The [manifest](extension/manifest.json) grants content scripts access to permitted HTTP and HTTPS sites and related frames. There are no external inference or analytics requests. Training uses synthetic examples. Tests also include passages from this repository. Installing development tools can require network access.

- **Saving starts off.** Enable it in the corpus. Turning it off preserves existing entries and stops history lookups. Blocked content can contain private data. Up to 1,500 recently matched passages are saved in the profile's IndexedDB without separate encryption. Records include the first site origin and up to ten recent distinct origins. Older records may retain paths.
- Cache keys use SHA-256 over case-sensitive text with normalized whitespace. Unmatched candidates are not persisted. Passages over 32,000 UTF-16 units count toward the badge but are not saved. Incognito history is skipped.
- The corpus and inspector display untrusted text. An agent with browser or screen access could read these views or operate the controls. Remove entries individually or clear the corpus. Deleting history does not exempt future matches. Reload pages to clear in-memory decisions.
- A page reader can see text before the mutation observer runs. Split paragraphs, late content, images, canvas, PDFs, browser UI, editable areas and direct API reads can escape filtering. A missing restriction never grants permission.

## Development requirements

Use Node.js 20 or later and npm. The tested setup used Node 24, npm 11 and Playwright 1.66.0. Playwright is a development dependency. Run these commands from the repository root.

```sh
npm ci
npx playwright install chromium --no-shell
npm test
```

On Linux runners that also need system libraries, use `npx playwright install --with-deps chromium --no-shell`. The tests run loopback pages in temporary Chromium profiles.

To run the Firefox smoke test, install desktop Firefox and [geckodriver](https://github.com/mozilla/geckodriver/releases). Start `geckodriver` in one terminal, then run `npm run test:firefox` in another. Set `GECKODRIVER_PORT` if the driver uses a port other than 4444. The test uses a temporary extension copy and a fresh headless Firefox profile.

| File | Purpose |
| --- | --- |
| [test.cjs](test.cjs) | DOM and accessibility checks, frames, timing, editable fields and paired paragraphs |
| [firefox.cjs](firefox.cjs) | Firefox site switch, automatic reload, filtering, inspection, badge, saved matches and URL redaction |
| [integration.cjs](integration.cjs) | Search, provenance, badge counts, URL redaction and persistence after restarting with zeroed test weights |
| [train.cjs](train.cjs) | Generate 1,098 synthetic training rows and fit logistic regression locally |
| [examples.txt](examples.txt) and [holdout.txt](holdout.txt) | Regression fixtures, excluded from training |

To reproduce the bundled model, run `npm run train` and check `git diff -- extension/weights.js`. Training overwrites that file. The regression tests do not measure real-world precision or recall.

## Icon artwork

[The shield](art/aegent.svg) and [small toolbar variant](art/toolbar.svg) are editable SVG sources. Run `npm run icons` after the development setup to rebuild the transparent PNGs in `extension/icons/`. Chrome loads the checked-in PNGs directly.
