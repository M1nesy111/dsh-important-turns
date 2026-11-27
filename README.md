# Important turns

English | [中文](README.zh.md)

Star the turns that matter in a DeepSeek Harness conversation, then find them again.

A **turn** is one user question and the answer it produced. Four entry points work on that same unit:

- **Star a reply.** Every finished assistant reply carries a ☆ on its action row: click it to star that turn, click the ★ again to unstar it.
- **Right-click the rail.** On the conversation's right-edge turn rail, right-click one tick to star or unstar that turn — the fastest way to mark a turn whose reply is long gone from the screen.
- **Review the list.** Right column → **Important turns** (or the star in the Session header) lists every starred turn of this conversation with its colour, note, reply opener and time. Each row has **Jump**, **Note**, **Remove** and a colour dot that cycles through the palette.
- **See it on the rail.** A starred turn's tick grows from the host's 20×2 px to a longer, thicker, coloured mark, and the colour is the star's own unless you set one colour for all of them.

## Install

Verified on DeepSeek Harness **0.2.2-rc.5** (Desktop, Web).

```sh
dsh plugin --profile desktop add github:M1nesy111/dsh-important-turns
# or a release tarball
dsh plugin --profile desktop add https://github.com/M1nesy111/dsh-important-turns/releases/latest/download/dsh-important-turns-0.2.0.tgz
```

In DSH Desktop the same two addresses work in **Settings → Plugins → Add plugin**. The package ships no dependencies and no build step: `client.js` is the finished browser bundle, so an install never runs a script and needs no restart beyond the one the plugin manager reports.

## Settings → Important turns

- **Use one colour**: one marker colour for every starred turn (otherwise each keeps its own).
- **Use one length**: one marker length, 22–28 px (otherwise starred ticks vary in that range).
- **Right-click on the rail stars a turn**: turn the gesture off if you only want the ☆ on replies.

A preview shows both tick styles beside the controls.

## Storage and limits

Stars live in browser `localStorage`, one key per conversation (`dsh-important-turns:v1:<sessionId>`); the appearance preferences are one record for the whole device (`dsh-important-turns:prefs:v1`), so a change applies to every conversation and every window of this app. Clearing site data removes stars. One conversation keeps at most 200 stars.

The plugin was called `dsh-turn-stars` before 0.2.0: stars written under those older keys are read once and copied to the current keys, so an upgrade does not lose them.

The plugin makes no network request, calls no model, and reads no file. It never writes the Session log, the profile, or another plugin's data. Turning it off removes the star buttons, the panel, the rail colouring and the settings section; the stored stars remain until the same keys are cleared.

## How the rail marking works

The turn rail is drawn by `@deepseek-ai/dsh-client-ui-chat` and has no slot for decorations, so the plugin paints it from the outside with a stylesheet scoped to `[data-conversation-session="<id>"] nav`. It styles only the tick's existing `::before` geometry: the button's hit area, handlers and virtual-list position are untouched, so the rail keeps its fixed 10 px pitch. The selector for a turn is learned from the labels the host itself paints (`Jump to turn N`), with the chat dictionary as a fallback, so the rule never depends on a hard-coded English string.

A starred turn that is also the current turn gets a 1 px ring in the label colour, so the host's "you are here" cue survives the star.

## Package layout

| Path | Role |
| --- | --- |
| `client.js` | The whole browser half: the star action, the rail rules and gesture, the panel, the settings section, the copy dictionaries |
| `index.js` | Host half (empty — the bundle row needs a module) |
| `cordis.patch.yml` | Loader row inserted by the bundle |
| `locale/*.json` | Plugin Manager title and description |
| `icon.svg` | Plugin Manager icon |

The bundle's detail page in Plugin Manager falls back to this README; the package ships no separate detail document or screenshot.

## Licence

MIT.