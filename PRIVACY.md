# Aegent privacy policy

Applies to Aegent 0.6.1 for desktop Chrome and Firefox.

## What the extension sees

Aegent reads and changes page text on permitted HTTP and HTTPS sites, including frames. It examines visible and hidden text, comments, page descriptions, titles, tooltips, alternative text, and accessibility labels. This can include private communications and other sensitive information. The filter runs locally, including when history is off. It may remove legitimate site notices. It never grants access to a site.

Aegent temporarily hides the document while checking the site setting. On filtered pages it keeps the page hidden through the initial scan. A slow or incomplete load can delay display. Page scripts can still read the original content.

## Where data goes

Aegent follows the [Chrome Web Store’s Limited Use requirements](https://developer.chrome.com/docs/webstore/program-policies/limited-use) for the data it accesses in Chrome.

The extension runs its rules and model on your device. It sends no page content, browsing activity, analytics or model inputs to the developer, advertisers or external services. It does not sell data or use your history to train models. Text matches are used for filtering, badge counts and, if enabled, review and repeat detection. Opening a link to GitHub takes you to an external site subject to its own privacy practices.

## Inspection and site controls

Each non-private frame holds up to 100 recent blocked excerpts in memory for inspection, limited to 32,000 UTF-16 units each. This works with saving off. With saving off, the content script sends counts for badge updates and keeps excerpts in the frame until inspection. The inspection tab displays a snapshot with source origins and detection details. It can remain readable after the source tab closes or the corpus is cleared. Close the inspection tab to dismiss it. Anyone or any agent able to view the extension interface can read that text.

The popup checks the active hostname locally. Aegent uses the storage permission to keep exact hostnames you disable in local extension storage until you re-enable them or clear extension data. Host exceptions apply across tabs on load. The toolbar switch and **Manage allowlist** edit the same list. The active list is held in memory and saved locally in the background. Chrome uses the scripting permission to register an early start signal that excludes allowlisted hosts. Firefox asks the extension background page for the setting before scanning. On excluded sites a local check supports toolbar controls and skips scanning, reporting and saving page content.

## Optional history

Saving starts **off**. Click the toolbar icon, choose **Open corpus** and select **Save blocked passages on this device** to enable it. Aegent saves matched text, time and count, rule, model score when available, version, first site origin and up to ten recent distinct origins per passage. Origins include the scheme, host and any non-default port. New records omit paths, URL credentials, queries and fragments. The passage itself can still contain sensitive information, including full URLs. Earlier releases may have saved paths.

Aegent can store a hash of the spacing it checked, so a decision for one way of splitting a word does not carry over to another. Each passage can keep decisions for up to ten additional layouts. These decisions do not include additional copies of the passage.

Up to 1,500 recently matched passages are stored in the browser profile’s IndexedDB without additional encryption. A passage over 32,000 UTF-16 units is counted but not saved. Aegent skips recording in private browsing contexts. People with access to your browser profile may see saved data. Records have no time limit and remain until removed, evicted or the storage is cleared.

## Your controls

Turn saving off to stop new records and history lookups. A changed decision format can retire old entries from automatic matching while keeping them available for review. Existing entries remain visible. Use **Remove** for one entry or **Clear corpus** for all saved entries. Reload open pages to discard per-page decisions. Disable the extension and reload to stop page changes. Use a separate profile for testing.

For questions, [open an issue](https://github.com/foglerek/aegent/issues/new) without private data. Report security concerns [privately](https://github.com/foglerek/aegent/security/advisories/new).
