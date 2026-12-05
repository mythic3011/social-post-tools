# A1–E6 audit ledger

Baseline `05d0184db50a9bc037e95496d08d1375344d0191`, after fetch and fast-forward-only pull. Locations refer to the working source unless marked baseline. Each row counts the unit named in that row. Patterns can overlap. A lower bound means additional manual review is outstanding. A dash means no candidate was established in this pass. Generated bundles, the archived patch and dependencies are excluded from source counts.

| Pattern | Observed instances and disposition | Structural remedy |
|---|---|---|
| A1 | 8 candidate guards in `src/core/social-post-core.js:117,195,208,290`, `src/userscript/userscript.template.js:836`, `src/pwa/js/share-actions.js:75`, `src/pwa/js/page-capture-handoff.js:7`, `src/pwa/js/page-share-target.js:7`. The last two are module load-order guards. | Name each domain predicate in positive form. |
| A2 | —. `tests/chrome_cdp.py:75` holds several optional resources. Launch can acquire each independently before failure, so the optionals represent real intermediate states. | A lifecycle object with ownership of each acquired resource. |
| A3 | —. `src/core/social-post-core.js:149` permits absent author on `/t/` links. | A required field for data common to every outcome. |
| A4 | —. The freshness / cache TTL pair already enforces its upper bound in `src/userscript/userscript.template.js:610`. | A bounded duration pair. |
| A5 | —. `src/pwa/js/settings-store.js:26` has a nullable provider selection and independent action toggles. They control different operations. | One disabled variant per feature. |
| A6 | —. `build.py:124,144` consumes the standard subprocess result. `tests/chrome_cdp.py:130` owns a live process handle. | A process outcome with one success predicate. |
| A7 | —. `tests/chrome_cdp.py:237` clears process, port, profile, log and temporary directory together. | An owned resource scope with a single reset. |
| A8 | At least 1 fixed request boundary in `edge/threads-resolver/worker.mjs:30,286`. A JSON array used to undergo URL string coercion. | Validate the field's type in the URL parser. |
| A9 | —. `tests/chrome_cdp.py:18` declares a fieldless exception with a distinct catchable identity. | Remove unused marker types only after checking catches and dispatch. |
| B1 | At least 1 fixed duplicated portable-settings projection, baseline `src/core/social-post-core.js:616,635`. Resolver result literals still merit consolidation. | One projection function per wire shape. |
| B2 | At least 1 fixed repeated HTTPS/host check group in `edge/threads-resolver/worker.mjs:30`. Another candidate occurs in `build.py:33,43`. | Share a parser across callers. |
| B3 | 1 fixed duplicate normalize-and-project sequence in `src/core/social-post-core.js:620,639`. | Import delegates to the portable projection after checking its schema. |
| B4 | At least 2 platform dispatch sites in `src/core/social-post-core.js:119,140`. | Store the path parser and renderer in the platform descriptor. |
| B5 | —. Schema migrations in `src/userscript/userscript.template.js:593` select behavior by version and feature presence. | Explicit mode dispatch. |
| B6 | At least 1 fixed duplicate canonical redirect return in the resolver, baseline `edge/threads-resolver/worker.mjs:148,185`. | Resolve canonical redirects when processing the Location header. |
| B7 | 43 threshold candidates after the initial fixes. See location inventory below. | Split each operation along its domain stages. |
| B8 | At least 1 projection consolidated with B1. `src/pwa/provider-policy.js:68` snapshots persisted values for comparison, a distinct purpose. | One portable representation. |
| B9 | 1 fixed incremental touched-file list, baseline `scripts/set-version.py:28`. | Derive touched paths from the validated write plan. |
| C1 | At least 1 resolver error vocabulary spans `edge/threads-resolver/worker.mjs:145,201`. | Define error code and HTTP status in one error catalogue. |
| C2 | At least 1 duplicate canonicalization sequence removed from the resolver. Provider normalization still rebuilds the registry through `src/core/social-post-core.js:327,625`. | Pass the existing registry through selection. |
| C3 | No Rust sources. JS optional chaining at `src/pwa/js/share-actions.js:75` reads a nullable property. | Give fallible reads their own statement. |
| C4 | 1 misleading helper contract fixed in `scripts/set-version.py:13`. It promised exactly one match while capping the search at one. | Check full match cardinality. |
| C5 | 3 dead userscript helpers removed, baseline `src/userscript/userscript.template.js:1065,1073,1084`. Catch-and-ignore paths require separate review. | Keep URL policy in its live core implementation. |
| C6 | 1 analogous assertion in `tests/chrome_cdp.py:93`. A negative retry count can skip the loop. | Validate the retry count and rethrow directly on the final attempt. |
| C7 | No Rust escape hatches. The assertion in C6 is test infrastructure. | An explicit checked result. |
| D1 | At least 1 fixed redirect parsing boundary in `edge/threads-resolver/worker.mjs:30,175`. | Pass a parsed URL from the admission function. |
| D2 | At least 2 fixed weak checks in `edge/threads-resolver/worker.mjs:30,220` covering URL field type and media type. | Parse the input format at its boundary. |
| D3 | 2 fixed late checks in `scripts/set-version.py:24` and `edge/threads-resolver/worker.mjs:227` covering release metadata and body size. | Validate a bounded input before committing work. |
| D4 | At least 1 review candidate in `edge/threads-resolver/worker.mjs:145` covering distinct causes of upstream read failures. | Carry a bounded internal cause code without recording user URLs. |
| D5 | 1 reviewed false positive in `src/userscript/userscript.template.js:617`. The pre-v5 HTTP migration has an explicit compatibility rationale. | Keep the exception in a named migration. |
| D6 | 2 fixed first-match-only checks, baseline `scripts/set-version.py:14,65`. `tests/version_audit.py:30` also selects the first matching lock package. | Require exactly one matching record. |
| E1 | 0 shell command inspectors found. | Use the invoked program's argument grammar. |
| E2 | At least 1 fixed policy across core admission, import/export and four settings consumers. See `src/core/social-post-core.js:167,175,624,639`, `src/userscript/userscript.template.js:586`, `src/pwa/js/settings-store.js:47`, `src/pwa/link-lab.js:17`, `src/pwa/provider-policy.js:73`. | Strictly decode the opt-in at the shared boundary. |
| E3 | Candidate `build.py:145` passes absolute file paths. They cannot start with a dash on the supported POSIX invocation. `scripts/configure-github-repo.sh:12` takes an operator-provided positional repository name. | Parse the repository identifier and terminate option parsing for positional arguments. |
| E4 | `mise.toml:15` and `package.json:6` declare executable project tasks. Both are intentional build entry points. Trust scope matters for calling them. | An operator-owned task registry for running code across trust boundaries. |
| E5 | 0 command-wrapper admission policies found. | One wrapper grammar registry if an inspector is introduced. |
| E6 | 0 dynamic shell-string launches found in the application and Python helpers. Three subprocess sites take argv at `build.py:124,144` and `tests/chrome_cdp.py:130`. Shell entry points exist in `tests/run.sh:1`, `scripts/configure-github-repo.sh:1` and CI workflow `run` steps. | Use explicit argv at process boundaries. Removing declarative shell tasks also requires changing the workflow contract. |

## B7 inventory

Lizard CSV, JavaScript and Python, physical span over 80 lines or CCN over 15. Each number is a function start line. Classic-script wrappers marked W enclose independent declarations. The long fixture function marked F returns JavaScript test text. These require different treatment from oversized executable operations.

| File | Start lines |
|---|---|
| `src/core/social-post-core.js` | 5 W, 183, 288, 512, 570 |
| `src/userscript/userscript.template.js` | 32 W, 578, 821, 894, 970, 1376, 1450, 1617, 2273, 2642, 2854, 3103, 3208, 3590, 3749 |
| `src/pwa/js/page-share-target.js` | 3 W, 15 |
| `src/pwa/js/install-manager.js` | 4 W, 94 |
| `src/pwa/js/settings-store.js` | 3 W |
| `src/pwa/js/components.js` | 10 W |
| `src/pwa/js/page-settings.js` | 3 W, 33 |
| `src/pwa/js/share-actions.js` | 4 W, 74 |
| `src/pwa/install-bootstrap.js` | 1 |
| `src/pwa/provider-policy.js` | 1 W |
| `src/pwa/link-lab.js` | 1 W |
| `edge/threads-resolver/worker.mjs` | 145, 267 |
| `tests/run-fixtures.py` | 154 F |
| `tests/share_target_enhancement_browser.py` | 49 |
| `tests/pages_audit.py` | 132, 203 |
| `tests/link_lab_browser.py` | 75 |
| `tests/ui_browser_smoke.py` | 57 |
| `tests/core.test.js` | 5 |
| `build.py` | 156 |

## Verification

An isolated source copy built successfully and completed `tests/run.sh` with exit 0 and 389 PASS lines, including the Chrome fixtures and browser workflows. The run used Node 24.20.0, Python 3.13.12, uv 0.12.5 and locked Python dependencies. A separate disposable release fixture verified a valid six-file update and rejection of a duplicate README badge with every file byte-identical after rejection. Multi-file writes can still fail partway on filesystem errors. Hosted deployment was outside this verification.
