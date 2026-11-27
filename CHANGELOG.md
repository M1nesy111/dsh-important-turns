# Changelog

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