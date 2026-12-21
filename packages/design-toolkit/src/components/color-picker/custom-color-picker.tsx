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
'use client';

import 'client-only';
import { clsx } from '@accelint/design-foundation/lib/utils';
import Check from '@accelint/icons/check';
import ColorPickerIcon from '@accelint/icons/color-picker';
import CopyToClipboard from '@accelint/icons/copy-to-clipboard';
import { type KeyboardEvent, type ReactElement, useRef, useState } from 'react';
import { VisuallyHidden } from 'react-aria/VisuallyHidden';
import { ColorArea } from 'react-aria-components/ColorArea';
import { type Color, ColorField } from 'react-aria-components/ColorField';
import { ColorPicker as AriaColorPicker } from 'react-aria-components/ColorPicker';
import { ColorSlider } from 'react-aria-components/ColorSlider';
import { ColorThumb } from 'react-aria-components/ColorThumb';
import { Input } from 'react-aria-components/Input';
import { Label } from 'react-aria-components/Label';
import { SliderTrack } from 'react-aria-components/Slider';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { Button } from '../button';
import { DialogContent } from '../dialog/content';
import { DialogTrigger } from '../dialog/trigger';
import { Icon } from '../icon';
import { Popover } from '../popover';
import styles from './styles.module.css';
import type { CustomColorPickerProps } from './types';

// A field without a channel edits the whole color as hex.
const INPUT_CHANNELS = {
  hex: [undefined],
  rgb: ['red', 'green', 'blue'],
} as const;

function blurOnEnter(event: KeyboardEvent<HTMLInputElement>): void {
  if (event.key === 'Enter') {
    event.currentTarget.blur();
  }
}

/**
 * CustomColorPicker - A color picker with HSB, hex or RGB, and copy controls.
 *
 * Opens a popover with a saturation/brightness area, a hue slider, hex or RGB
 * input fields, and a copy-to-clipboard button.
 *
 * @param props - {@link CustomColorPickerProps}
 * @param props.colorValue - The current color value.
 * @param props.inputFormat - Input fields in the popover: `'hex'` or `'rgb'` (default).
 * @param props.isActive - Whether this picker is the active selection source.
 * @param props.isDisabled - Whether the trigger button and the popover's area, slider, and fields are disabled. The copy button stays enabled.
 * @param props.onChange - Change handler callback when color is updated.
 * @param props.onChangeEnd - Called once at the end of each interaction that changed the color.
 * @param props.className - Additional CSS class name for the trigger button.
 * @returns The CustomColorPicker component.
 *
 * @remarks
 * `onChangeEnd` fires when a color area or hue slider drag ends, after each
 * keyboard step on the area, slider, or fields, and when a field commits a
 * changed value on Enter or blur. A press that ends without changing the color
 * does not fire it.
 *
 * The copy button copies the color in the current input format (`#RRGGBB` or
 * `rgb(r, g, b)`). For 2 seconds afterward it shows a check icon, its
 * accessible name is "Copied", and a visually hidden status region announces
 * the copied value (for example, "Copied #1C7E4C"). A failed copy shows no
 * feedback.
 *
 * @example
 * ```tsx
 * const [color, setColor] = useState(parseColor('#ff0000'));
 *
 * <CustomColorPicker
 *   colorValue={color}
 *   onChange={setColor}
 * />
 * ```
 */
export function CustomColorPicker({
  className,
  colorValue,
  inputFormat = 'rgb',
  isActive,
  isDisabled,
  onChange,
  onChangeEnd,
}: Readonly<CustomColorPickerProps>): ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const { copiedKey, copy } = useCopyToClipboard<string>();
  const isCopied = copiedKey !== null;
  // React Aria ends a press with onChangeEnd even when the color didn't move,
  // so only report the end of an interaction that changed the color.
  const hasUnreportedChange = useRef(false);

  const handleChange = (color: Color) => {
    hasUnreportedChange.current = true;
    onChange(color);
  };

  // A ColorField calls onChange with its committed (or stepped) color after
  // React Aria runs the surrounding ColorPicker's onChange, so the field's call
  // also ends the interaction.
  const handleChangeEnd = (color: Color | null) => {
    if (!(color && hasUnreportedChange.current)) {
      return;
    }

    hasUnreportedChange.current = false;
    onChangeEnd?.(color);
  };

  return (
    <DialogTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
      <Button
        variant='icon'
        size='xsmall'
        isDisabled={isDisabled}
        aria-label='Open custom color picker'
        className={clsx(styles.pickerControlButton, className)}
        data-selected={isActive || null}
      >
        <Icon>
          <ColorPickerIcon color={colorValue.toString('hex')} />
        </Icon>
      </Button>

      <Popover placement='bottom start'>
        <DialogContent className='flex min-w-[220px] flex-col gap-m'>
          <AriaColorPicker value={colorValue} onChange={handleChange}>
            <ColorArea
              colorSpace='hsb'
              xChannel='saturation'
              yChannel='brightness'
              className={styles.colorArea}
              isDisabled={isDisabled}
              onChangeEnd={handleChangeEnd}
            >
              <ColorThumb className={styles.colorThumb} />
            </ColorArea>

            <ColorSlider
              colorSpace='hsb'
              channel='hue'
              className={styles.hueSlider}
              isDisabled={isDisabled}
              onChangeEnd={handleChangeEnd}
            >
              <SliderTrack className={styles.hueSliderTrack}>
                <ColorThumb className={styles.hueSliderThumb} />
              </SliderTrack>
            </ColorSlider>

            <div className={styles.inputRow}>
              <div
                className={clsx(
                  styles.inputRowFields,
                  inputFormat === 'rgb' && styles.rgbFieldsContainer,
                )}
              >
                {INPUT_CHANNELS[inputFormat].map((channel) => (
                  <ColorField
                    key={channel ?? 'hex'}
                    colorSpace={channel && 'rgb'}
                    channel={channel}
                    className={styles.colorField}
                    isDisabled={isDisabled}
                    onChange={handleChangeEnd}
                  >
                    <Label className={styles.colorFieldLabel}>
                      {channel ? channel.charAt(0).toUpperCase() : 'Hex'}
                    </Label>
                    <Input
                      className={styles.colorFieldInput}
                      onKeyDown={blurOnEnter}
                    />
                  </ColorField>
                ))}
              </div>

              <Button
                variant='icon'
                aria-label={isCopied ? 'Copied' : 'Copy color'}
                onPress={() => {
                  const colorText = colorValue.toString(inputFormat);

                  // The copied text is the key, so the status announces what
                  // was copied even if the color changes during the feedback.
                  copy(colorText, colorText);
                }}
              >
                <Icon>{isCopied ? <Check /> : <CopyToClipboard />}</Icon>
              </Button>
            </div>

            {/* Always rendered so screen readers pick up the text change; a
                focused button's label change alone usually isn't announced. */}
            <VisuallyHidden role='status'>
              {copiedKey && `Copied ${copiedKey}`}
            </VisuallyHidden>
          </AriaColorPicker>
        </DialogContent>
      </Popover>
    </DialogTrigger>
  );
}
