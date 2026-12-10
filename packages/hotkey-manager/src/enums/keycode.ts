/*
 * Copyright 2026 Hypergiant Galactic Systems Inc. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */
/** biome-ignore-all lint/style/useNamingConvention: Ignore naming convention for keycode enum */

import type { SafeEnum } from '@accelint/core';

/**
 * Common keycodes for the {@link KeyboardEvent}.
 *
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/UI_Events/Keyboard_event_code_values | Keyboard event code values}
 *
 * @example
 * ```typescript
 * import { Keycode, registerHotkey } from '@accelint/hotkey-manager';
 *
 * // Register a hotkey for Cmd+S
 * const saveHotkey = registerHotkey({
 *   key: {
 *     code: Keycode.KeyS,
 *     meta: true,
 *   },
 *   onKeyUp: () => console.log('Save triggered'),
 * });
 *
 * // Register a hotkey for Escape
 * const cancelHotkey = registerHotkey({
 *   key: {
 *     code: Keycode.Escape,
 *   },
 *   onKeyUp: () => console.log('Cancel triggered'),
 * });
 * ```
 */
export const Keycode: Readonly<{
  readonly KeyA: 'KeyA';
  readonly KeyB: 'KeyB';
  readonly KeyC: 'KeyC';
  readonly KeyD: 'KeyD';
  readonly KeyE: 'KeyE';
  readonly KeyF: 'KeyF';
  readonly KeyG: 'KeyG';
  readonly KeyH: 'KeyH';
  readonly KeyI: 'KeyI';
  readonly KeyJ: 'KeyJ';
  readonly KeyK: 'KeyK';
  readonly KeyL: 'KeyL';
  readonly KeyM: 'KeyM';
  readonly KeyN: 'KeyN';
  readonly KeyO: 'KeyO';
  readonly KeyP: 'KeyP';
  readonly KeyQ: 'KeyQ';
  readonly KeyR: 'KeyR';
  readonly KeyS: 'KeyS';
  readonly KeyT: 'KeyT';
  readonly KeyU: 'KeyU';
  readonly KeyV: 'KeyV';
  readonly KeyW: 'KeyW';
  readonly KeyX: 'KeyX';
  readonly KeyY: 'KeyY';
  readonly KeyZ: 'KeyZ';
  readonly Digit0: 'Digit0';
  readonly Digit1: 'Digit1';
  readonly Digit2: 'Digit2';
  readonly Digit3: 'Digit3';
  readonly Digit4: 'Digit4';
  readonly Digit5: 'Digit5';
  readonly Digit6: 'Digit6';
  readonly Digit7: 'Digit7';
  readonly Digit8: 'Digit8';
  readonly Digit9: 'Digit9';
  readonly Slash: 'Slash';
  readonly IntlBackslash: 'IntlBackslash';
  readonly Equal: 'Equal';
  readonly Minus: 'Minus';
  readonly BracketRight: 'BracketRight';
  readonly BracketLeft: 'BracketLeft';
  readonly Enter: 'Enter';
  readonly Quote: 'Quote';
  readonly Semicolon: 'Semicolon';
  readonly Tab: 'Tab';
  readonly Space: 'Space';
  readonly Backquote: 'Backquote';
  readonly Backspace: 'Backspace';
  readonly Escape: 'Escape';
  readonly CapsLock: 'CapsLock';
  readonly MetaLeft: 'MetaLeft';
  readonly MetaRight: 'MetaRight';
  readonly AltLeft: 'AltLeft';
  readonly AltRight: 'AltRight';
  readonly ControlLeft: 'ControlLeft';
  readonly ControlRight: 'ControlRight';
  readonly ShiftLeft: 'ShiftLeft';
  readonly ShiftRight: 'ShiftRight';
  readonly NumpadDecimal: 'NumpadDecimal';
  readonly NumpadMultiply: 'NumpadMultiply';
  readonly NumpadAdd: 'NumpadAdd';
  readonly NumLock: 'NumLock';
  readonly AudioVolumeUp: 'AudioVolumeUp';
  readonly AudioVolumeDown: 'AudioVolumeDown';
  readonly AudioVolumeMute: 'AudioVolumeMute';
  readonly NumpadDivide: 'NumpadDivide';
  readonly NumpadEnter: 'NumpadEnter';
  readonly NumpadSubtract: 'NumpadSubtract';
  readonly NumpadEqual: 'NumpadEqual';
  readonly Numpad0: 'Numpad0';
  readonly Numpad1: 'Numpad1';
  readonly Numpad2: 'Numpad2';
  readonly Numpad3: 'Numpad3';
  readonly Numpad4: 'Numpad4';
  readonly Numpad5: 'Numpad5';
  readonly Numpad6: 'Numpad6';
  readonly Numpad7: 'Numpad7';
  readonly Numpad8: 'Numpad8';
  readonly Numpad9: 'Numpad9';
  readonly IntlYen: 'IntlYen';
  readonly IntlRo: 'IntlRo';
  readonly NumpadComma: 'NumpadComma';
  readonly F1: 'F1';
  readonly F2: 'F2';
  readonly F3: 'F3';
  readonly F4: 'F4';
  readonly F5: 'F5';
  readonly F6: 'F6';
  readonly F7: 'F7';
  readonly F8: 'F8';
  readonly F9: 'F9';
  readonly F10: 'F10';
  readonly F11: 'F11';
  readonly F12: 'F12';
  readonly Insert: 'Insert';
  readonly Home: 'Home';
  readonly PageUp: 'PageUp';
  readonly Delete: 'Delete';
  readonly End: 'End';
  readonly PageDown: 'PageDown';
  readonly ArrowLeft: 'ArrowLeft';
  readonly ArrowRight: 'ArrowRight';
  readonly ArrowDown: 'ArrowDown';
  readonly ArrowUp: 'ArrowUp';
}> = Object.freeze({
  KeyA: 'KeyA',
  KeyB: 'KeyB',
  KeyC: 'KeyC',
  KeyD: 'KeyD',
  KeyE: 'KeyE',
  KeyF: 'KeyF',
  KeyG: 'KeyG',
  KeyH: 'KeyH',
  KeyI: 'KeyI',
  KeyJ: 'KeyJ',
  KeyK: 'KeyK',
  KeyL: 'KeyL',
  KeyM: 'KeyM',
  KeyN: 'KeyN',
  KeyO: 'KeyO',
  KeyP: 'KeyP',
  KeyQ: 'KeyQ',
  KeyR: 'KeyR',
  KeyS: 'KeyS',
  KeyT: 'KeyT',
  KeyU: 'KeyU',
  KeyV: 'KeyV',
  KeyW: 'KeyW',
  KeyX: 'KeyX',
  KeyY: 'KeyY',
  KeyZ: 'KeyZ',
  Digit0: 'Digit0',
  Digit1: 'Digit1',
  Digit2: 'Digit2',
  Digit3: 'Digit3',
  Digit4: 'Digit4',
  Digit5: 'Digit5',
  Digit6: 'Digit6',
  Digit7: 'Digit7',
  Digit8: 'Digit8',
  Digit9: 'Digit9',
  Slash: 'Slash',
  IntlBackslash: 'IntlBackslash',
  Equal: 'Equal',
  Minus: 'Minus',
  BracketRight: 'BracketRight',
  BracketLeft: 'BracketLeft',
  Enter: 'Enter',
  Quote: 'Quote',
  Semicolon: 'Semicolon',
  Tab: 'Tab',
  Space: 'Space',
  Backquote: 'Backquote',
  Backspace: 'Backspace',
  Escape: 'Escape',
  CapsLock: 'CapsLock',
  MetaLeft: 'MetaLeft',
  MetaRight: 'MetaRight',
  AltLeft: 'AltLeft',
  AltRight: 'AltRight',
  ControlLeft: 'ControlLeft',
  ControlRight: 'ControlRight',
  ShiftLeft: 'ShiftLeft',
  ShiftRight: 'ShiftRight',
  NumpadDecimal: 'NumpadDecimal',
  NumpadMultiply: 'NumpadMultiply',
  NumpadAdd: 'NumpadAdd',
  NumLock: 'NumLock',
  AudioVolumeUp: 'AudioVolumeUp',
  AudioVolumeDown: 'AudioVolumeDown',
  AudioVolumeMute: 'AudioVolumeMute',
  NumpadDivide: 'NumpadDivide',
  NumpadEnter: 'NumpadEnter',
  NumpadSubtract: 'NumpadSubtract',
  NumpadEqual: 'NumpadEqual',
  Numpad0: 'Numpad0',
  Numpad1: 'Numpad1',
  Numpad2: 'Numpad2',
  Numpad3: 'Numpad3',
  Numpad4: 'Numpad4',
  Numpad5: 'Numpad5',
  Numpad6: 'Numpad6',
  Numpad7: 'Numpad7',
  Numpad8: 'Numpad8',
  Numpad9: 'Numpad9',
  IntlYen: 'IntlYen',
  IntlRo: 'IntlRo',
  NumpadComma: 'NumpadComma',
  F1: 'F1',
  F2: 'F2',
  F3: 'F3',
  F4: 'F4',
  F5: 'F5',
  F6: 'F6',
  F7: 'F7',
  F8: 'F8',
  F9: 'F9',
  F10: 'F10',
  F11: 'F11',
  F12: 'F12',
  Insert: 'Insert',
  Home: 'Home',
  PageUp: 'PageUp',
  Delete: 'Delete',
  End: 'End',
  PageDown: 'PageDown',
  ArrowLeft: 'ArrowLeft',
  ArrowRight: 'ArrowRight',
  ArrowDown: 'ArrowDown',
  ArrowUp: 'ArrowUp',
} as const);

/**
 * A [KeyboardEvent](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent) code.
 *
 * @example
 * ```typescript
 * import type { Keycode } from '@accelint/hotkey-manager';
 *
 * // Use as a type for function parameters
 * function handleKeyPress(code: Keycode): void {
 *   console.log(`Key pressed: ${code}`);
 * }
 *
 * // Type-safe keycode references
 * const key: Keycode = 'KeyA';
 * ```
 */
export type Keycode = SafeEnum<typeof Keycode>;
