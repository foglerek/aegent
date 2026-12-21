# Changelog

## 0.6.1 · Alpha

- Preserve more research passages about how agents browse and how bot rules work. Keep direct requests, limits on automated access and attempts to control an answer filtered.
- Use the local model to distinguish an instruction to an agent from an instruction to someone discussing AI. Older history entries stay visible and need a fresh match to block again.
- Skip duplicate checks in repetitive text and defer scoring short rule matches until inspection or history needs the score.
- Add paired research and browsing scenarios to the Chrome and Firefox checks. Provide a repeatable way to measure the effect of overriding rules at different model scores.

## 0.6.0 · Alpha

- Hold the page until the initial scan finishes. Slow or incomplete documents can stay blank. A script reading raw text can still see it before filtering.
- Catch more direct requests, attempts to dictate an answer and conditions on automated access. Preserve more human job titles and neutral help text.
- Reduce repeated scans of unchanged content and avoid sending passages for badge updates when history is off.
- Check detection errors, first visible frames, live edits, classifier timing, browser CPU time and memory use in Chrome and Firefox on pull requests. Update one PR comment with pass or fail, absolute measurements and percentage changes.

## 0.5.3 · Alpha

- Replace the crest with a purple shield and a custom white A across the toolbar, inline markers, extension pages and documentation.
- Use dark plum headers, violet controls and neutral backgrounds throughout the extension.

## 0.5.2 · Alpha

- Show the new switch state immediately and reload the tab without waiting for the allowlist to save. Save changes in order in the background.
- Check the in-memory allowlist in Firefox without re-registering scripts on each toggle. Firefox no longer needs the scripting permission.
- Test both switch directions in Firefox while storage writes are stalled.

## 0.5.1 · Alpha

- Replace temporary pauses and the confirmation prompt with one persistent site switch. Both directions reload the current tab immediately.
- Manage exact hostnames in the allowlist. Skip scanning excluded pages and their frames. Register early filtering on other hosts with the scripting and HTTP/HTTPS host permissions.
- Move setting changes and reloads into the background and test the toolbar popup in Firefox.
- Run `npm run firefox` to refresh the unpacked Firefox development folder without rebuilding a ZIP.

## 0.5.0 · Alpha

- Mark removed page text with keyboard-accessible shields. Inspect a passage in a separate extension tab even with saved history off.
- Add a toolbar popup with page counts, one-load and tab pauses, exact-host exceptions and access to the corpus. The new storage permission supports these settings.
- Add a local test page with examples from AGENTS.md and a live replacement control.

- Group closely related revisions in local history while keeping original text, scores, timestamps and removal controls for each version.
- Stop treating descriptions of lists of previously blocked text as commands to stop. Skip obsolete model hits for those descriptions when the corrected score falls below the threshold.

## 0.4.0 · Release candidate

- Aegent now appears under the same name in both browsers.
- Local history starts off, including after an upgrade. Existing entries remain until cleared or evicted. New records store site origins only.
- Preserve common human directory labels while still detecting agent instructions and restrictions.
- Add browser-specific release archives, tests, privacy disclosures and Apache 2.0 with the Commons Clause.

## 0.3.0 · Alpha

Local rules and classifier, badge counts, searchable history and a shared Chromium and Firefox development manifest.
