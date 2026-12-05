# Complexity audit

Scope: `src/**/*.js` and `edge/**/*.mjs` after the settings-init split. Generated bundles, `dist/`, and dependencies are out of scope. Line numbers are the working tree.

## Method

Cyclomatic weight is not guessed from length. `ast-grep` lists every function, then a second scan counts decision nodes: `if`, `for`, `for-in`, `while`, `do`, `switch` case, `catch`, `?:`, and `&&` / `||` / `??`. Each decision is charged to the innermost function that contains it. Reported `M` is `1 + decisions`. A long function with a low `M` is a straight-line builder, not a branch knot.

Asymptotic cost is judged separately. Decision count does not mean a superlinear algorithm.

## Init

`sanitizeSettings` was one migration (about `M=32`). It is now an ordered pipeline. Each stage owns one settings section and sees the raw value only when a schema upgrade needs it:

| Stage | Role | M |
|---|---|---|
| `normalizeSecuritySettings` | copy sanitizer, insecure-HTTP flag, legacy `http://` builder upgrade | 7 |
| `normalizeUiSettings` | feedback flag; infer `menuStyle` for schema `< 10` | 9 |
| `normalizeActionSettings` | pre-v4 system-share enable, order, enabled flags | 6 |
| `normalizeCaptureSettings` | capture booleans, clamps, default mode | 2 |
| `normalizeSharingSettings` | Telegram and system-share length and template | 3 |
| `normalizeCustomBuilderSettings` | custom builders, then selected builder ids | 9 |
| `sanitizeSettings` | merge defaults, run the stages | 2 |

`DEFAULT_ACTION_ORDER` is also the pre-schema-10 menu order. Changing it without a new migration changes the “user reordered the menu” test. `DEFAULT_SHARE_TEMPLATE` is the shared `{author}\n\n{text}` fallback.

`start()` calls `initializePageContext()` (`M=1`). The document-start tail stays written out. `tests/run-fixtures.py` splices from `installClipboardSanitizer();` through the IIFE close. Folding that tail into the helper removes the splice and the fixture run cannot inject its test API.

Telegram text is not `configuredShareText`. System share strips only on strict `false` and a non-empty token. Telegram still strips on any falsy `includeAuthor` / `includeText`, and still trims when the token itself is empty. The URL choice is shared (`configuredTargetUrl`); the text choice is `telegramShareText`.

## Decision hotspots

Highest `M` after the split. These are branch knots, not evidence of a bad big-O by themselves.

| M | Lines | Location | What the branches are |
|---|---|---|---|
| 57 | 95 | `src/pwa/js/page-share-target.js:15` `renderShareTarget` | One screen, many optional nodes and actions |
| 32 | 95 | `src/userscript/userscript.template.js:3611` `showHandoffBar` | Bar states, buttons, capture resume |
| 27 | 71 | `src/userscript/userscript.template.js:2071` `fetchImageBlob` | MIME, size, redirect, and abort checks |
| 26 | 59 | `src/userscript/userscript.template.js:923` `loadCaptureCache` | Per-entry validation of a bounded cache |
| 26 | 46 | `src/core/social-post-core.js:183` `normalizeCustomBuilder` | Three builder types, each with its own URL rules |
| 26 | 30 | `src/userscript/userscript.template.js:850` `normalizeCaptureProvenance` | Field-by-field provenance cleanup |
| 23 | 30 | `src/pwa/js/install-manager.js:94` `syncInstallDiagnostics` | Install-state matrix |
| 22 | 64 | `src/pwa/js/share-actions.js:74` `resolveThreadsShareAlias` | Resolver HTTP and body checks |
| 22 | 40 | `src/userscript/userscript.template.js:3770` `scanHandoff` | DOM walk for a handoff root |
| 22 | 35 | `src/userscript/userscript.template.js:1479` `extractMedia` | Selector and attribute fallbacks |
| 21 | 56 | `edge/threads-resolver/worker.mjs:145` `resolveThreadsAlias` | Redirect loop plus error vocabulary |
| 19 | 28 | `src/core/social-post-core.js:570` `canonicalJsonValue` | JSON type cases |

Longest function is `renderSettingsDialog` (`src/userscript/userscript.template.js:3229`, 326 lines, `M=11`). It is a form builder. Splitting it would not change its cost.

## Asymptotic cost

No hot path grows with an unbounded user list. The caps already sit next to the work:

| Work | Bound | Cost |
|---|---|---|
| Custom builders | 32 | linear in builders, then a fixed platform pair |
| Capture cache | 8 entries, byte caps | linear in entries |
| Media package / archive images | 8 files, byte caps | linear in images, dominated by fetch |
| Share candidates | URLs found in title, text, and the share URL | linear, then a tiny sort |
| Resolver redirects | 5 | constant |
| `canonicalJsonValue` | one settings or capture object | `O(n log n)` from sorted keys, `n` is that object |
| Platform host match | 2 platforms | constant |

Repeated linear work, not a complexity bug: `uniqueShareCandidates` canonicalizes each URL, then `runSharePipeline` parses the winner again. `compareCaptureSnapshots` builds a projection and `JSON.stringify`s it. Both inputs are one post or one share envelope.

The only cost that tracks page size is DOM capture (`querySelectorAll` per selector, then visibility and exclusion checks). That is linear in matched nodes. It is not nested over the whole document.

`renderShareTarget` at `M=57` is the worst decision knot. It does not allocate or loop over growing data. Flattening it is a readability change, and it has to stay behavior-identical for the share-target page. It was left as one function.

## What changed

- Settings init is six stages plus a short `sanitizeSettings`.
- `start()` reuses `initializePageContext()`. The fixture splice tail does not.
- Telegram keeps its own text rules. An earlier edit had sent it through `configuredShareText`; that dropped empty-token trimming and treated only strict `false` as “off”. That edit is reverted.
- `src/pwa/sw.js` serves share-target and capture-handoff navigations through one `cachedShell`. The query string is still not forwarded.
- `scripts/configure-github-repo.sh` passes each comma-separated topic as its own `--add-topic`. One joined string was a single topic.

## Coverage

Read in full, not only by call sites:

| Unit | Result |
|---|---|
| `src/core/social-post-core.js` | AST inventory of every function, plus a read of canonicalize, builders, share pipeline, and portable settings. Bounded. |
| `src/core/providers.json`, `providers.data.js` | Six built-in builders. Generated data matches the JSON. No runtime loop. |
| `src/userscript/userscript.template.js` | AST inventory of 215 functions. High-`M` functions and the settings init path were read. DOM capture is linear in matched nodes. |
| `src/pwa/*.js`, `src/pwa/js/*.js` | Read, including `sw.js`, `components.js`, `install-manager.js`, `link-lab.js`, and the page renderers. |
| `src/pwa/*.html`, `link-lab.html` | Read. Utility pages are `noindex`. Share and handoff set `no-referrer`. Privacy page sets `script-src 'none'`. |
| `src/pwa/styles/input.css` | Read. Scoped to `.spt-app`. No algorithmic cost. |
| `src/pwa/manifest.webmanifest` | GET share target for `title`, `text`, and `url` only. |
| `edge/threads-resolver/worker.mjs`, `wrangler.jsonc` | Redirect cap 5. Shared URL parser. |
| `build.py`, `scripts/*.py`, `scripts/configure-github-repo.sh` | Fixed file sets. Topic flags are split. |
| `tests/pages_audit.py` | Read. Predicate table over workflows and the built site. |
| `tests/run-fixtures.py` | Read. Splices the userscript at the literal startup tail and drives four DOM fixtures. |
| `tests/ui_browser_smoke.py`, `tests/link_lab_browser.py`, `tests/seo_audit.py` | Read. Layout, Link Lab, and SEO checks. No production algorithm. |
| `tests/fixtures/*.html` | Read. Static X and Threads cards, including one real Threads DOM sample. |
| Remaining `tests/*.py`, `tests/*.js`, `tests/*.mjs` | Read during the earlier pass (`core`, resolver, PWA, provider, version, static, and browser harness). |

No further superlinear path showed up in those files. HTML, CSS, the manifest, fixtures, and generated provider data do not allocate or loop over growing input.
