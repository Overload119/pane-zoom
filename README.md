# Pane Zoom

Expand one part of your Obsidian workspace without closing the rest. Zoom a whole tab group to keep its tabs together, or give one note in a stack the full editing area. Click the restore icon in the tab bar to return to your splits.

## Using Pane Zoom

Open the command palette and search for **Pane Zoom**.

| Command | What happens |
| --- | --- |
| Toggle tab group zoom | Expand the current group. In a stack, the other tabs remain visible beside the selected note. |
| Toggle single tab zoom | Expand one note and hide the other tabs in its stack. Regular tab groups keep their tab bar. |
| Restore layout | Show the other groups and return to the previous split sizes. |

Run the same toggle twice to restore, or run the other toggle to switch modes. You can also right-click a file tab for both zoom options. The ribbon button zooms a group and restores either mode.

To use a keyboard shortcut, open **Settings → Hotkeys**, search for **Pane Zoom**, and assign a key to your preferred command. Try `Cmd+Shift+X` on macOS or `Ctrl+Shift+X` on Windows and Linux if it is free.

Zoom follows the selected tab in the main window. Using the file explorer, Search, or Outline keeps your note in view. When you restore, each stack returns to its previous scroll position. If you selected a different tab, Pane Zoom brings that tab into view.

## Options

- **Hide sidebars while zoomed** is off by default. On desktop, turn it on to temporarily hide both sidebars. The plugin leaves their open and closed states alone.
- **Restore layout on new split** is on by default. Turn it off to follow the selected group when you split a pane. Opening a tab in an existing group keeps zoom active.

## Installation

Requires Obsidian 1.15.1 or later. Tested on macOS with Obsidian Desktop 1.15.1. Mobile has not been verified. Pop-out windows are outside the zoom area.

1. Download [the latest release](https://github.com/Overload119/pane-zoom/releases/latest). Use the three attached files, `main.js`, `manifest.json`, and `styles.css`.
2. Put them together in `.obsidian/plugins/pane-zoom/` inside your vault.
3. Reload Obsidian and enable **Pane Zoom** in **Settings → Community plugins**.

If you use [BRAT](https://github.com/TfTHacker/obsidian42-brat), add `https://github.com/Overload119/pane-zoom` as a beta plugin.

Disable other pane maximizers before using Pane Zoom. Obsidian themes or plugins that change the workspace structure may affect sizing.

## Privacy

Pane Zoom uses local workspace elements and stores only its settings. It makes no network requests, collects no telemetry, and does not read or change note contents.

## Development

Use Node.js 22 or later.

```sh
npm ci
npx playwright install chromium
npm test
npm run build
```

The tests exercise nested splits, sidebar isolation, stacked tabs, and restoration in Chromium. For development, run `npm run dev` and copy the three release files into a disposable vault.

## Credits

Inspired by [deathau’s Maximise Active Pane](https://github.com/deathau/maximise-active-pane-obsidian) and the people who [reported layout problems and suggested improvements](https://github.com/deathau/maximise-active-pane-obsidian/issues). Pane Zoom is an independent implementation with its own plugin ID and two zoom modes. It includes no code or assets from the original project.

[MIT license](LICENSE)
