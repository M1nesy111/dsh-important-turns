# Changelog

## 0.2.3 — 2026-11-29

The rail marker no longer depends on where the rail is mounted or on the Session container.

- The rail rules are published as one head-level stylesheet from both the Session header entry and the panel, so the colours survive a header entry that is not mounted in the current layout.
- Every rule and every jump target is emitted twice — scoped to `[data-conversation-session]` and unscoped (`nav button[data-index][aria-label=…]`) — and the label spellings are learned from any rail on screen, so a rail mounted outside that container still matches.
- The panel reports `On the rail n/m · k rules` under the list, so a marker that was never generated can be told apart from one that is merely outside the rail's virtual window.

## 0.2.2 — 2026-11-29

A pass over the jump's feel and over per-row rendering.

- A jump rings the row it landed on for a moment, so the landing point is visible; a target far outside the viewport is jumped to instantly instead of being smooth-scrolled across several screens.
- While history is being paged, that card's **Jump** reads "Paging…" and is disabled; switching conversations abandons the walk.
- Every reply row now subscribes to its own turn's star only, and the store keeps unchanged rows' object identity, so starring one reply no longer re-renders every other star button.
- Preferences are read through one cached record and one pair of window listeners instead of two listeners per reply row.
- The opener lookup for stars without a captured title only scans the node list when such a star exists.

## 0.2.1 — 2026-11-29

Jump now reaches starred turns the transcript has not loaded.

- Jump takes three routes, cheapest first: scroll to the turn's own row in the loaded transcript, click the host's rail mark when it happens to be painted, and only then page the chat's own "load older" control. The rail is a virtual list, so a mark outside the visible window — or a conversation with a single turn, where the rail is not rendered at all — used to make Jump answer "not on the rail".
- The paging walk is bounded (20 seconds, 60 pages, a stall counter) and reports progress with "Paging back to that turn…"; it says the turn could not be reached only when the walk runs out.
- Every DOM lookup is scoped to the Session's own container, so a second mounted conversation cannot supply the row or the history button.

## 0.2.0 — 2026-11-27

Renamed from `dsh-turn-stars` to `dsh-important-turns`, so the package name says what the plugin is for: marking the important turns of a DSH conversation.

- Stars, preferences and the right-column tab survive the rename: rows written under the old `dsh-turn-stars:v1:<id>` keys are read once and copied to `dsh-important-turns:v1:<id>`, and the old preference key is honoured until you change a setting.
- The visible name is now **Important turns** / **重要轮次**.
- No behaviour change otherwise.

## 0.1.0 — 2026-11-27

First release.

- A star on every finished reply's action row stars that turn; a right-click on the turn rail's tick does the same for any loaded turn.
- Every star takes a colour and an optional note, editable in the Turn stars panel.
- The **Turn stars** right-column panel lists this conversation's stars in reading order, with Jump, note editing, colour cycling, Remove, Copy list and Clear all.
- A starred turn keeps a longer, thicker, coloured tick on the host's turn rail; the current turn keeps its "you are here" ring.
- Settings → Turn stars: one colour or per-star colours, one marker length (22–28 px) or varied lengths, and the right-click gesture switch.
- Stars live in `localStorage`, one key per conversation; appearance preferences are one record per device and follow the app's other windows.
- No Host behaviour, no dependencies, no build step, no network: the browser bundle is committed.