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
import { rgba255TupleToHex } from '@accelint/converters/hex';
import { uuid } from '@accelint/core';
import { clsx } from '@accelint/design-foundation/lib/utils';
import {
  isRgba255Tuple,
  type Rgba255Tuple,
} from '@accelint/predicates/is-rgba-255-tuple';
import { type ReactElement, useEffect, useMemo, useState } from 'react';
import {
  type Color,
  ColorSwatch,
  ColorSwatchPicker,
  ColorSwatchPickerItem,
  type ColorSwatchPickerProps,
  parseColor,
} from 'react-aria-components/ColorSwatchPicker';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { Label } from '../label';
import { CustomColorPicker } from './custom-color-picker';
import { NoColorButton } from './no-color-button';
import styles from './styles.module.css';
import type { ColorPickerProps } from './types';

const DEFAULT_CUSTOM_COLOR = parseColor('#ECECE6');
const TRANSPARENT_COLOR = parseColor('rgba(0, 0, 0, 0)');

/**
 * Normalizes supported color inputs for picker state and React Aria color props.
 *
 * @param value - A color string, React Aria Color object, RGBA 255 tuple, or undefined.
 * @returns The original value, converting RGBA 255 tuples to hex strings.
 */
function normalizeColor(value: string | Color | Rgba255Tuple): string | Color;
function normalizeColor(
  value: string | Color | Rgba255Tuple | undefined,
): string | Color | undefined;
function normalizeColor(
  value: string | Color | Rgba255Tuple | undefined,
): string | Color | undefined {
  return isRgba255Tuple(value) ? rgba255TupleToHex(value) : value;
}

function toColor(value: string | Color): Color {
  return typeof value === 'string' ? parseColor(value) : value;
}

function getColorKey(value: string | Color | Rgba255Tuple | undefined) {
  const normalizedValue = normalizeColor(value);

  if (normalizedValue === undefined) {
    return undefined;
  }

  return toColor(normalizedValue).toString('hexa');
}

function resolveStaticPickerClassName(
  className: ColorSwatchPickerProps['className'] | undefined,
) {
  if (typeof className === 'function') {
    return className({} as never);
  }

  return className;
}

function getSelectionKind(
  currentValue: string | Color | undefined,
  isSwatchSelection: boolean,
) {
  if (currentValue === undefined) {
    return 'none';
  }

  return isSwatchSelection ? 'swatch' : 'custom';
}

function renderSwatchItems(
  items: { color: string | Color; key: string }[],
  classNames: ColorPickerProps['classNames'],
  isDisabled?: boolean,
) {
  return items.map((item) => (
    <ColorSwatchPickerItem
      key={item.key}
      className={composeRenderProps(classNames?.item, (className) =>
        clsx(styles.item, className),
      )}
      color={item.color}
      isDisabled={isDisabled}
    >
      <ColorSwatch
        className={composeRenderProps(classNames?.swatch, (className) =>
          clsx(styles.swatch, className),
        )}
      />
    </ColorSwatchPickerItem>
  ));
}

function renderPickerContent({
  allowEmptySelection,
  classNames,
  currentColor,
  customPickerInputFormat,
  defaultValue,
  handleCustomColorChange,
  handleNoColorClick,
  handleSwatchChange,
  hasExtraButtons,
  isControlled,
  isDisabled,
  labelId,
  lastCustomColor,
  onChangeEnd,
  rest,
  selectionKind,
  showCustomPicker,
  swatchItems,
}: {
  allowEmptySelection?: boolean;
  classNames?: ColorPickerProps['classNames'];
  currentColor: Color | undefined;
  customPickerInputFormat?: ColorPickerProps['customPickerInputFormat'];
  defaultValue: ColorPickerProps['defaultValue'];
  handleCustomColorChange: (newColor: Color) => void;
  handleNoColorClick: () => void;
  handleSwatchChange: (newValue: string | Color) => void;
  hasExtraButtons: boolean | undefined;
  isControlled: boolean;
  isDisabled?: boolean;
  labelId: string | undefined;
  lastCustomColor: Color;
  onChangeEnd?: ColorPickerProps['onChangeEnd'];
  rest: Omit<
    ColorPickerProps,
    | 'allowEmptySelection'
    | 'classNames'
    | 'customPickerInputFormat'
    | 'defaultValue'
    | 'isDisabled'
    | 'isRequired'
    | 'items'
    | 'label'
    | 'onChange'
    | 'onChangeEnd'
    | 'ref'
    | 'showCustomPicker'
    | 'value'
  >;
  selectionKind: 'none' | 'swatch' | 'custom';
  showCustomPicker?: boolean;
  swatchItems: ReactElement[];
}) {
  if (hasExtraButtons) {
    return (
      <div
        className={clsx(
          styles.picker,
          resolveStaticPickerClassName(classNames?.picker),
        )}
      >
        {allowEmptySelection && (
          <NoColorButton
            isActive={selectionKind === 'none'}
            isDisabled={isDisabled}
            onClick={handleNoColorClick}
          />
        )}

        <ColorSwatchPicker
          {...rest}
          aria-labelledby={labelId}
          className={classNames?.picker}
          value={
            selectionKind === 'swatch' && currentColor !== undefined
              ? currentColor
              : TRANSPARENT_COLOR
          }
          onChange={handleSwatchChange}
          layout='grid'
          style={{ display: 'contents' }}
        >
          {swatchItems}
        </ColorSwatchPicker>

        {showCustomPicker && (
          <CustomColorPicker
            inputFormat={customPickerInputFormat}
            isActive={selectionKind === 'custom'}
            isDisabled={isDisabled}
            colorValue={
              selectionKind === 'custom' && currentColor !== undefined
                ? currentColor
                : lastCustomColor
            }
            onChange={handleCustomColorChange}
            onChangeEnd={onChangeEnd}
          />
        )}
      </div>
    );
  }

  return (
    <ColorSwatchPicker
      {...rest}
      aria-labelledby={labelId}
      {...(isControlled
        ? { value: currentColor }
        : { defaultValue: normalizeColor(defaultValue) })}
      onChange={handleSwatchChange}
      className={composeRenderProps(classNames?.picker, (className) =>
        clsx(styles.picker, className),
      )}
    >
      {swatchItems}
    </ColorSwatchPicker>
  );
}

/**
 * Renders a color swatch picker with optional empty-selection and custom-color controls.
 *
 * @param props - The color picker props.
 * @param props.allowEmptySelection - Whether to show a button that clears the current selection.
 * @param props.classNames - Custom class names for color picker sub-elements.
 * @param props.classNames.container - Class name for the outer container element.
 * @param props.classNames.label - Class name for the label element.
 * @param props.classNames.picker - Class name for the swatch picker container.
 * @param props.classNames.item - Class name for each swatch picker item.
 * @param props.classNames.swatch - Class name for each rendered color swatch.
 * @param props.customPickerInputFormat - Input fields in the custom color popover: `'hex'` or `'rgb'` (default).
 * @param props.defaultValue - Initial selected color for uncontrolled usage.
 * @param props.isDisabled - Whether the "no color" button, every swatch, and the custom color picker are disabled.
 * @param props.isRequired - Whether the associated field is required.
 * @param props.items - Color values to render as selectable swatches.
 * @param props.label - Label text displayed above the picker.
 * @param props.ref - Ref forwarded to the root container element.
 * @param props.showCustomPicker - Whether to show the custom color picker control.
 * @param props.value - Controlled selected color value.
 * @param props.onChange - Called when the selected color changes or is cleared.
 * @param props.onChangeEnd - Called once at the end of each interaction that changed the color.
 * @returns The rendered color picker component.
 *
 * @remarks
 * Supports color strings, React Aria Color objects, and RGBA 255 tuples through prop normalization.
 *
 * Use `onChange` for a live preview and `onChangeEnd` to persist a color once per
 * interaction. A swatch or "no color" click fires both. In the custom color
 * popover, `onChange` fires on every drag move and `onChangeEnd` fires when the
 * drag ends, after each keyboard step, and when a field commits.
 *
 * @example
 * ```tsx
 * const colors = ['#ff0000', '#00ff00', '#0000ff'];
 *
 * <ColorPicker
 *   items={colors}
 *   value="#ff0000"
 *   showCustomPicker
 *   customPickerInputFormat="hex"
 *   onChange={(color) => {
 *     console.log('Selected color:', color);
 *   }}
 *   onChangeEnd={(color) => {
 *     saveColor(color?.toString('hex'));
 *   }}
 *   classNames={{
 *     picker: 'gap-4',
 *     item: 'rounded-lg',
 *     swatch: 'size-8',
 *   }}
 * />
 * ```
 */
export function ColorPicker(props: ColorPickerProps): ReactElement {
  const {
    allowEmptySelection,
    classNames,
    customPickerInputFormat,
    defaultValue,
    isDisabled,
    isRequired,
    items,
    label,
    ref,
    showCustomPicker,
    value,
    onChange,
    onChangeEnd,
    ...rest
  } = props;

  const isControlled = Object.hasOwn(props, 'value');

  const labelId = useMemo(
    () => (label ? uuid({ path: [label] }) : undefined),
    [label],
  );

  const normalizedItems = useMemo(
    () =>
      items.map((item) => {
        const color = normalizeColor(item);

        return {
          color,
          key: toColor(color).toString('hexa'),
        };
      }),
    [items],
  );

  const [internalValue, setInternalValue] = useState<
    string | Color | undefined
  >(() => normalizeColor(defaultValue));

  const [lastCustomColor, setLastCustomColor] = useState<Color>(() => {
    const initialColor =
      normalizeColor(isControlled ? value : defaultValue) ??
      normalizedItems[0]?.color ??
      DEFAULT_CUSTOM_COLOR;

    return toColor(initialColor);
  });

  const currentValue = isControlled ? normalizeColor(value) : internalValue;
  const currentValueKey = getColorKey(currentValue);
  const currentColor = useMemo(() => {
    if (currentValue === undefined) {
      return undefined;
    }

    return toColor(currentValue);
  }, [currentValue]);
  const isSwatchSelection =
    currentValueKey !== undefined &&
    normalizedItems.some((item) => item.key === currentValueKey);
  const selectionKind = getSelectionKind(currentValue, isSwatchSelection);
  const lastCustomColorKey = lastCustomColor.toString('hexa');
  const shouldSyncLastCustomColor =
    selectionKind === 'custom' &&
    currentColor !== undefined &&
    currentValueKey !== undefined &&
    currentValueKey !== lastCustomColorKey;

  useEffect(() => {
    if (shouldSyncLastCustomColor && currentColor !== undefined) {
      setLastCustomColor(currentColor);
    }
  }, [currentColor, shouldSyncLastCustomColor]);

  const updateInternalValue = (nextValue: string | Color | undefined) => {
    if (!isControlled) {
      setInternalValue(nextValue);
    }
  };

  // A click is a whole interaction, so it also reports its end, unless it picked
  // the color that was already selected (for example "No color" while empty).
  const commitColor = (nextColor: Color | undefined) => {
    updateInternalValue(nextColor);
    onChange?.(nextColor);

    if (getColorKey(nextColor) !== currentValueKey) {
      onChangeEnd?.(nextColor);
    }
  };

  const handleNoColorClick = () => commitColor(undefined);

  const handleSwatchChange = (newValue: string | Color) =>
    commitColor(toColor(newValue));

  const handleCustomColorChange = (newColor: Color) => {
    updateInternalValue(newColor);
    setLastCustomColor(newColor);
    onChange?.(newColor);
  };

  const hasExtraButtons = allowEmptySelection || showCustomPicker;
  const swatchItems = renderSwatchItems(
    normalizedItems,
    classNames,
    isDisabled,
  );

  return (
    <div ref={ref} className={clsx(styles.container, classNames?.container)}>
      {label && (
        <Label
          className={classNames?.label}
          id={labelId}
          isRequired={isRequired}
        >
          {label}
        </Label>
      )}
      {renderPickerContent({
        allowEmptySelection,
        classNames,
        currentColor,
        customPickerInputFormat,
        defaultValue,
        handleCustomColorChange,
        handleNoColorClick,
        handleSwatchChange,
        hasExtraButtons,
        isControlled,
        isDisabled,
        labelId,
        lastCustomColor,
        onChangeEnd,
        rest,
        selectionKind,
        showCustomPicker,
        swatchItems,
      })}
    </div>
  );
}

export { CustomColorPicker } from './custom-color-picker';
export { NoColorButton } from './no-color-button';
