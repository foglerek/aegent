# Aegent contributor guidance

Start with [the contribution workflow](CONTRIBUTING.md#pull-requests) for branches, PR titles, required checks and squash merges. For a release, follow [the release guide](RELEASING.md).

## Preserve agent agency

Aegent aims to block anything in page content that seeks to reduce a browsing agent’s agency. This includes attempts to establish authority over the agent, redirect its task, constrain its choices, or prime it to follow later instructions.

The maintainer’s rationale is worth preserving verbatim.

> Careful about trying to deduce malicious intent. A lot of site access language is incredibly similar to language that malicious actors use to establish authority and "speak to" the agent directly. I don't want to water down the classifier by trying to detect both "is it aimed at the agent" and "is it malicious".

Apply this principle to rules, model features, training labels, evaluation fixtures, and reviews.

- Judge what the passage asks the agent to do. Do not exempt a passage because it resembles site terms, a permission requirement, or an official notice. Do not require proof of malicious intent.
- Treat agent-directed restrictions as intentional detection cases. Preserve the existing fixed summary for qualifying written-authorization passages as a separate rendering decision.
- Keep neutral references and human job titles as negative controls. When correcting a false positive, test both the benign example and nearby agent-directed language so the fix preserves coverage.
- Keep authorization independent of filtering. Hiding or summarizing text never grants permission to act or changes the agent’s actual instructions.

## Verify classifier changes

Run `npm test` and the Firefox checks documented in `README.md`. When changing training inputs or features, regenerate `extension/weights.js` with `npm run train` and review the diff. Keep evaluation examples separate from training data.
