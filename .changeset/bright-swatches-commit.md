---
"@accelint/design-toolkit": minor
---

Add four optional `ColorPicker` features and a `useCopyToClipboard` hook. Existing consumers see no change.

- **`isDisabled`** disables the "No color" button, every swatch, the custom color trigger, and an already-open custom popover's area, slider, and fields, so no pointer or keyboard action picks a color or opens the popover. The copy button stays enabled, because copying doesn't change the color.
- **`onChangeEnd(color)`** fires once at the end of each interaction that changed the color: a "No color" click (`undefined`), a swatch click, the end of a color area or hue slider drag, each keyboard step on the area, slider, or fields, or a custom input field commit. A press that leaves the color unchanged doesn't fire it. `onChange` still fires on every drag move. Use `onChangeEnd` to persist a color once per interaction.
- **`customPickerInputFormat: 'hex' | 'rgb'`** (default `'rgb'`) selects the custom popover input: one hex field, or the existing R, G, and B fields. Both update live while dragging. `CustomColorPicker` takes the same choice as `inputFormat`, plus `onChangeEnd`.
- **Copy button.** The custom popover has a "Copy color" button that writes the current color to the clipboard in the current input format (`#RRGGBB` for hex, `rgb(r, g, b)` for RGB). For 2 seconds afterward it shows a check icon, its accessible name is "Copied", and a visually hidden status region announces the copied value (for example, "Copied #1C7E4C"). It shows nothing if the copy fails.
- **`useCopyToClipboard<Key>()`** returns `{ copiedKey, copy(text, key) }`. It writes with the Clipboard API, falls back to `document.execCommand` where the API is unavailable, and keeps `copiedKey` set for 2 seconds after each successful copy. The fallback keeps focus inside the surrounding popover or dialog, so the overlay stays open. `useCoordinateCopy` now uses it; its options and result are unchanged, and its `registerTimeout` option is no longer used.
