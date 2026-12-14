# Thread Polish for Hermes

A cleaner chat thread for the Hermes web and desktop app. It's a desktop plugin you can switch off at any time.

- **Your messages** appear as right-aligned bubbles in your accent colour, with the time underneath.
- **Answers** have no box, larger text with more line spacing, underlined links, and inline code shown as small chips.
- **Thought** and **Worked for …** become rounded pills.
- **Tool calls look like cards.** Hermes already records each command, its exit code and its output. This gives every call its own card in a monospace font, so a long turn is easier to scan.
- **Show tool steps** opens the newest turns' "Worked for …" automatically, so you can see which tools ran without clicking.
- **Copy, Fork and Retry** stay visible under each answer, which matters on phones because they have no hover.
- **Bubble in the bot's colour:** your messages take the colour Hermes gives the bot you're chatting with (the colour in its avatar swatch). Text switches between white and black so it stays readable. Chats without a bot colour use your accent colour.
- It follows your theme, light or dark, and adjusts its layout for phones.

| Before | After |
|---|---|
| ![Stock Hermes thread](docs/images/before.png) | ![The same chat with Thread Polish](docs/images/after.png) |

## Safe to try

It only changes how the thread looks:
- It adds one `<style>` tag and one attribute on `<html>`, and never rewrites the app's own elements.
- "Show tool steps" opens a fold the same way your own click would.
- No network calls, no server half, no config changes, nothing stored on the server.
- Turning it off, or uninstalling it, puts the app back exactly as it was.

## Settings

**Settings › Plugins › Thread Polish**, saved per device:

| Switch | Default | What it does |
|---|---|---|
| Thread Polish | on | The whole skin |
| Show tool steps | on | Opens the two newest "Worked for …" folds once; if you close one, it stays closed |
| Bubble in the bot's colour | on | Bubble colour follows the bot's Hermes profile colour |
| Compact text | off | Slightly smaller text and spacing |

![Settings](docs/images/settings.png)

## Install

Copy `desktop/plugin.js` to `<HERMES_HOME>/desktop-plugins/thread-polish/plugin.js`. The app picks it up without a restart.

## Develop

```sh
node scripts/build.mjs                  # desktop/plugin.src.js + desktop/skin.css -> desktop/plugin.js
node --test tests/plugin.test.mjs       # every rule is scoped; the build is current; imports are SDK + React only
```

`skin.css` is plain CSS on the app's own theme variables (`--ui-blue`, `--ui-accent`, `--ui-text-*`, `--font-mono`, …). It targets the thread's stable `data-slot` / `data-tool-*` markers, such as `aui_user-message-root`, `aui_turn-work-summary`, `[data-tool-row]` and `tool-title`.

## Limits (v0.2)

- **Missing message header.** There is no avatar and name row on each answer, because the app doesn't render one that CSS could restyle.
- **Failed tool calls look like the others.** I haven't found a marker for them yet.
- **Phone widths are only tested in a desktop browser**, not on a real phone.
- **Composer and app header unchanged.** Only the thread is restyled.
- **Unknown future markers.** If a future Hermes renames these markers, the parts tied to them simply stop applying; nothing breaks.

## License

MIT
