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
import type { Rgba255Tuple } from '@accelint/predicates/is-rgba-255-tuple';
import type { RefAttributes } from 'react';
import type { Color } from 'react-aria-components';
import type {
  ColorSwatchPickerItemProps,
  ColorSwatchPickerProps,
  ColorSwatchProps,
} from 'react-aria-components/ColorSwatchPicker';
import type { LabelProps } from 'react-aria-components/Label';

/**
 * Props for the ColorPicker component.
 */
export type ColorPickerProps = Omit<
  ColorSwatchPickerProps,
  'children' | 'defaultValue' | 'layout' | 'onChange' | 'value'
> &
  RefAttributes<HTMLDivElement> & {
    /** Custom class names for sub-elements. */
    classNames?: {
      /** Class name for the outer container element. */
      container?: string;
      /** Class name for the label element. */
      label?: LabelProps['className'];
      /** Class name for the picker container. */
      picker?: ColorSwatchPickerProps['className'];
      /** Class name for individual swatch items. */
      item?: ColorSwatchPickerItemProps['className'];
      /** Class name for the color swatch elements. */
      swatch?: ColorSwatchProps['className'];
    };
    /** Default selected color value. Accepts a color string, Color object, or RGBA 255 tuple. */
    defaultValue?: ColorSwatchPickerProps['defaultValue'] | Rgba255Tuple;
    /** Controlled selected color value. Accepts a color string, Color object, or RGBA 255 tuple. */
    value?: ColorSwatchPickerProps['defaultValue'] | Rgba255Tuple;
    /** Array of color values to display as selectable swatches. Accepts color strings, Color objects, or RGBA 255 tuples. */
    items: (ColorSwatchPickerItemProps['color'] | Rgba255Tuple)[];
    /** Whether the associated field is required. */
    isRequired?: boolean;
    /** Label text displayed above the picker. */
    label?: string;
    /** Whether to allow null/no color selection by showing the "no color" button as the first option. */
    allowEmptySelection?: boolean;
    /** Whether to show the custom color picker button as the last option. */
    showCustomPicker?: boolean;
    /** Input fields shown in the custom color popover: one hex field, or R, G, and B fields. Defaults to `'rgb'`. */
    customPickerInputFormat?: CustomColorPickerProps['inputFormat'];
    /** Whether the picker is disabled. Blocks pointer and keyboard picks on the "no color" button, every swatch, the custom color trigger, and an open custom color popover's area, slider, and fields. The copy button stays enabled. */
    isDisabled?: boolean;
    /** Callback when color selection changes. Can be undefined when allowEmptySelection is true and no color is selected. */
    onChange?: (value: Color | undefined) => void;
    /**
     * Callback once at the end of each interaction that changed the color: a "no color" click, a swatch click,
     * the end of a custom color area or hue slider drag, each keyboard step on the area, slider, or fields,
     * or a custom field commit on Enter or blur. Not called on intermediate drag moves or on a press that
     * leaves the color unchanged.
     */
    onChangeEnd?: (value: Color | undefined) => void;
  };

export interface CustomColorPickerProps {
  /** The current color value. */
  colorValue: Color;
  /** Input fields shown in the popover: one hex field, or R, G, and B fields. Defaults to `'rgb'`. */
  inputFormat?: 'hex' | 'rgb';
  /** Whether this picker is the active selection source. */
  isActive?: boolean;
  /** Whether the trigger button and the popover's area, slider, and fields are disabled. The copy button stays enabled. */
  isDisabled?: boolean;
  /** Change handler callback when color is updated. */
  onChange: (color: Color) => void;
  /**
   * Called once at the end of each interaction that changed the color: a color area or hue slider drag,
   * each keyboard step on the area, slider, or fields, or a field commit on Enter or blur. Not called on a
   * press that leaves the color unchanged.
   */
  onChangeEnd?: (color: Color) => void;
  /** Additional CSS class name for the trigger button. */
  className?: string;
}

/**
 * Props for the NoColorButton component.
 */
export interface NoColorButtonProps {
  /** Whether the button is currently active. */
  isActive?: boolean;
  /** Whether the button is disabled. */
  isDisabled?: boolean;
  /** Click handler callback. */
  onClick: () => void;
  /** Additional CSS class name. */
  className?: string;
}
