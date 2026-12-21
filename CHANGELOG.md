# Changelog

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
