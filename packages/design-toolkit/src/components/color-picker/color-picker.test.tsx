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

import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { parseColor } from 'react-stately/Color';
import { describe, expect, it, vi } from 'vitest';
import { ColorPicker } from './';
import { CustomColorPicker } from './custom-color-picker';
import { NoColorButton } from './no-color-button';
import type { Rgba255Tuple } from '@accelint/predicates/is-rgba-255-tuple';
import type { ColorPickerProps } from './types';

const items = [
  '#ECECE6',
  '#898989',
  '#62a6ff',
  '#30D27E',
  '#FCA400',
  '#D4231D',
];

function setup(props: Partial<ColorPickerProps> = {}) {
  return {
    ...render(<ColorPicker items={items} {...props} />),
    ...props,
  };
}

function getOptionByColor(color: string) {
  const colorKey = parseColor(color).toString('hexa');
  const option = screen
    .getAllByRole('option')
    .find(
      (currentOption) => currentOption.getAttribute('data-key') === colorKey,
    );

  if (option === undefined) {
    throw new Error(`Unable to find color option for ${color}`);
  }

  return option;
}

/**
 * Drags the open popover's color area thumb left, one pixel per move, so the
 * saturation never clamps at the area edge.
 * jsdom has no PointerEvent, so React Aria falls back to mouse events.
 */
function dragColorArea(moveCount: number, afterMove?: () => void) {
  const thumb = screen.getByRole('slider', { name: 'Color picker' })
    .parentElement as HTMLElement;
  const area = thumb.parentElement as HTMLElement;

  vi.spyOn(area, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 100, 100),
  );

  const pointerAt = (clientX: number) => ({
    button: 0,
    clientX,
    clientY: 50,
    pageX: clientX,
    pageY: 50,
  });

  fireEvent.mouseDown(thumb, pointerAt(50));

  for (let i = 1; i <= moveCount; i++) {
    fireEvent.mouseMove(window, pointerAt(50 - i));
    afterMove?.();
  }

  fireEvent.mouseUp(window, pointerAt(50 - moveCount));
}

async function openCustomPicker(props: Partial<ColorPickerProps> = {}) {
  const user = userEvent.setup();
  const view = setup({ showCustomPicker: true, ...props });

  await user.click(
    screen.getByRole('button', { name: 'Open custom color picker' }),
  );

  return { ...view, user };
}

const extraControlsCases = [
  { name: 'with extra controls', extraControls: true },
  { name: 'without extra controls', extraControls: false },
];

describe('ColorPicker', () => {
  it('should render', () => {
    setup();

    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('should render with RGBA tuple items', () => {
    const rgbaItems: Rgba255Tuple[] = [
      [255, 0, 0, 255],
      [0, 255, 0, 255],
      [0, 0, 255, 255],
    ];

    render(<ColorPicker items={rgbaItems} />);

    const listbox = screen.getByRole('listbox');
    expect(listbox).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(3);
  });

  it('selects the RGBA tuple passed as defaultValue', () => {
    const rgbaItems: Rgba255Tuple[] = [
      [255, 0, 0, 255],
      [0, 255, 0, 255],
    ];

    render(<ColorPicker items={rgbaItems} defaultValue={[255, 0, 0, 255]} />);

    const [redOption, greenOption] = screen.getAllByRole('option');
    expect(redOption).toHaveAttribute('aria-selected', 'true');
    expect(greenOption).toHaveAttribute('aria-selected', 'false');
  });

  it('renders a controlled RGBA tuple value as the selected swatch', () => {
    const rgbaItems: Rgba255Tuple[] = [
      [255, 0, 0, 255],
      [0, 255, 0, 255],
    ];

    render(<ColorPicker items={rgbaItems} value={[0, 255, 0, 255]} />);

    const [redOption, greenOption] = screen.getAllByRole('option');
    expect(redOption).toHaveAttribute('aria-selected', 'false');
    expect(greenOption).toHaveAttribute('aria-selected', 'true');
  });

  it('supports mixed string and RGBA tuple items as selectable swatches', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const mixedItems: (string | Rgba255Tuple)[] = [
      '#FF0000',
      [0, 255, 0, 255],
      '#0000FF',
      [255, 255, 0, 255],
    ];

    render(<ColorPicker items={mixedItems} onChange={onChange} />);

    await user.click(screen.getAllByRole('option')[1]);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0]?.toString('hexa')).toBe(
      parseColor('#00ff00').toString('hexa'),
    );
  });

  it('should render a label when provided', () => {
    setup({ label: 'Pick a color' });

    expect(screen.getByText(/^Pick a color/)).toBeInTheDocument();
  });

  it('should render label without "(optional)" when isRequired is true', () => {
    setup({ label: 'Pick a color', isRequired: true });

    const label = screen.getByText('Pick a color');
    expect(label).toBeInTheDocument();
    expect(label).not.toHaveTextContent('(optional)');
  });

  it('should not render a label when not provided', () => {
    setup();

    expect(screen.queryByText('Pick a color')).not.toBeInTheDocument();
  });

  it('should render NoColorButton when allowEmptySelection is true', () => {
    setup({ allowEmptySelection: true });

    const noColorButton = screen.getByLabelText('No color');
    expect(noColorButton).toBeInTheDocument();
  });

  it('should not render NoColorButton when allowEmptySelection is false', () => {
    setup({ allowEmptySelection: false });

    expect(screen.queryByLabelText('No color')).not.toBeInTheDocument();
  });

  it('should render CustomColorPicker when showCustomPicker is true', () => {
    setup({ showCustomPicker: true });

    const customColorButton = screen.getByLabelText('Open custom color picker');
    expect(customColorButton).toBeInTheDocument();
  });

  it('should not render CustomColorPicker when showCustomPicker is false', () => {
    setup({ showCustomPicker: false });

    expect(
      screen.queryByLabelText('Open custom color picker'),
    ).not.toBeInTheDocument();
  });

  it('should render both NoColorButton and CustomColorPicker when both props are true', () => {
    setup({ allowEmptySelection: true, showCustomPicker: true });

    expect(screen.getByLabelText('No color')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Open custom color picker'),
    ).toBeInTheDocument();
  });

  it('marks the custom picker as active when mounted with a default custom value', () => {
    render(
      <ColorPicker
        items={items}
        allowEmptySelection
        showCustomPicker
        defaultValue='#123456'
      />,
    );

    expect(screen.getByLabelText('Open custom color picker')).toHaveAttribute(
      'data-selected',
    );

    for (const option of screen.getAllByRole('option')) {
      expect(option).toHaveAttribute('aria-selected', 'false');
    }
  });

  it('should call onChange when NoColorButton is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    setup({ allowEmptySelection: true, onChange });

    const noColorButton = screen.getByLabelText('No color');
    await user.click(noColorButton);

    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it('clears the selected swatch after choosing no color in extra-button mode', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <ColorPicker
        items={items}
        allowEmptySelection
        showCustomPicker
        onChange={onChange}
      />,
    );

    const [firstOption] = screen.getAllByRole('option');
    await user.click(firstOption);
    expect(firstOption).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByLabelText('No color'));

    expect(firstOption).toHaveAttribute('aria-selected', 'false');
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });

  it('should call onChange with a Color when a swatch is selected', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    setup({ onChange });

    await user.click(getOptionByColor('#30D27E'));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]?.toString('hexa')).toBe(
      parseColor('#30D27E').toString('hexa'),
    );
  });

  it('should select the controlled swatch when extra controls are enabled', () => {
    setup({
      allowEmptySelection: true,
      showCustomPicker: true,
      value: '#30D27E',
    });

    expect(getOptionByColor('#30D27E')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      screen.getByLabelText('Open custom color picker'),
    ).not.toHaveAttribute('data-selected');
  });

  it('should treat a matching defaultValue as a swatch selection when extra controls are enabled', () => {
    setup({
      allowEmptySelection: true,
      showCustomPicker: true,
      defaultValue: '#30D27E',
    });

    expect(getOptionByColor('#30D27E')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(
      screen.getByLabelText('Open custom color picker'),
    ).not.toHaveAttribute('data-selected');
  });

  it('should ignore pointer picks on every control when disabled', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();

    setup({
      allowEmptySelection: true,
      showCustomPicker: true,
      isDisabled: true,
      onChange,
      onChangeEnd,
    });

    await user.click(screen.getByRole('button', { name: 'No color' }));
    await user.click(getOptionByColor('#FCA400'));
    await user.click(
      screen.getByRole('button', { name: 'Open custom color picker' }),
    );

    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeEnd).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(getOptionByColor('#FCA400')).toHaveAttribute(
      'aria-selected',
      'false',
    );
  });

  it.each(extraControlsCases)(
    'should ignore keyboard picks when disabled $name',
    async ({ extraControls }) => {
      const user = userEvent.setup();
      const onChange = vi.fn();

      setup({
        allowEmptySelection: extraControls,
        showCustomPicker: extraControls,
        isDisabled: true,
        onChange,
      });

      await user.tab();
      await user.keyboard('{Enter}');
      await user.keyboard(' ');

      expect(onChange).not.toHaveBeenCalled();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      for (const option of screen.getAllByRole('option')) {
        expect(option).toHaveAttribute('aria-selected', 'false');
        expect(option).toHaveAttribute('aria-disabled', 'true');
      }
    },
  );

  it('should call onChange and onChangeEnd once with undefined when No color is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();

    setup({
      allowEmptySelection: true,
      showCustomPicker: true,
      value: '#D4231D',
      onChange,
      onChangeEnd,
    });

    await user.click(screen.getByRole('button', { name: 'No color' }));

    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith(undefined);
    expect(onChangeEnd).toHaveBeenCalledOnce();
    expect(onChangeEnd).toHaveBeenCalledWith(undefined);
  });

  it('should not call onChangeEnd when No color is clicked while the picker is already empty', async () => {
    const user = userEvent.setup();
    const onChangeEnd = vi.fn();

    setup({ allowEmptySelection: true, showCustomPicker: true, onChangeEnd });

    await user.click(screen.getByRole('button', { name: 'No color' }));

    expect(onChangeEnd).not.toHaveBeenCalled();
  });

  it.each(extraControlsCases)(
    'should call onChange and onChangeEnd once on a swatch click $name',
    async ({ extraControls }) => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      const onChangeEnd = vi.fn();

      setup({
        allowEmptySelection: extraControls,
        showCustomPicker: extraControls,
        onChange,
        onChangeEnd,
      });

      await user.click(getOptionByColor('#30D27E'));

      expect(onChange).toHaveBeenCalledOnce();
      expect(onChangeEnd).toHaveBeenCalledOnce();
      expect(onChangeEnd.mock.calls[0]?.[0]?.toString('hex')).toBe('#30D27E');
    },
  );

  it('should call onChange on every drag move and onChangeEnd once with the final color', async () => {
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();

    await openCustomPicker({
      allowEmptySelection: true,
      defaultValue: '#3A7FC2',
      onChange,
      onChangeEnd,
    });
    dragColorArea(5);

    expect(onChange).toHaveBeenCalledTimes(5);
    expect(onChangeEnd).toHaveBeenCalledOnce();
    expect(onChangeEnd.mock.calls[0]?.[0]?.toString('hexa')).toBe(
      onChange.mock.lastCall?.[0]?.toString('hexa'),
    );
  });

  it('should not call onChangeEnd when the color area is pressed without moving', async () => {
    const onChange = vi.fn();
    const onChangeEnd = vi.fn();

    await openCustomPicker({ value: '#30D27E', onChange, onChangeEnd });
    dragColorArea(0);

    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeEnd).not.toHaveBeenCalled();
  });

  it('should disable the open popover color controls but keep copy enabled when isDisabled turns on', async () => {
    const { rerender } = await openCustomPicker();

    rerender(<ColorPicker items={items} showCustomPicker isDisabled />);

    for (const control of [
      ...screen.getAllByRole('slider'),
      ...screen.getAllByRole('textbox'),
    ]) {
      expect(control).toBeDisabled();
    }

    // Copying reads the color without changing it, so it stays available.
    expect(screen.getByRole('button', { name: 'Copy color' })).toBeEnabled();
  });

  describe('customPickerInputFormat', () => {
    async function openHexPicker(props: Partial<ColorPickerProps> = {}) {
      const view = await openCustomPicker({
        allowEmptySelection: true,
        customPickerInputFormat: 'hex',
        defaultValue: '#3A7FC2',
        ...props,
      });

      return {
        ...view,
        hexField: screen.getByRole('textbox', { name: 'Hex' }),
      };
    }

    it('should show one hex field with the current color and no RGB fields', async () => {
      const { hexField } = await openHexPicker();

      expect(hexField).toHaveValue('#3A7FC2');
      expect(
        screen.queryByRole('textbox', { name: 'R' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('textbox', { name: 'G' }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('textbox', { name: 'B' }),
      ).not.toBeInTheDocument();
    });

    it('should update the hex field on each color area step', async () => {
      const { user, hexField } = await openHexPicker();
      const hexValues: string[] = [];

      act(() => screen.getByRole('slider', { name: 'Color picker' }).focus());

      for (let i = 0; i < 5; i++) {
        await user.keyboard('{ArrowLeft}');
        hexValues.push((hexField as HTMLInputElement).value);
      }

      expect(new Set(hexValues).size).toBe(5);
      expect(hexValues).not.toContain('#3A7FC2');
    });

    it('should commit a typed hex value on Enter', async () => {
      const onChange = vi.fn();
      const onChangeEnd = vi.fn();
      const { user, hexField } = await openHexPicker({ onChange, onChangeEnd });

      await user.clear(hexField);
      await user.type(hexField, 'FF8A00{Enter}');

      expect(onChange.mock.lastCall?.[0]?.toString('hex')).toBe('#FF8A00');
      expect(onChangeEnd).toHaveBeenCalledOnce();
      expect(onChangeEnd.mock.calls[0]?.[0]?.toString('hex')).toBe('#FF8A00');
    });

    it('should revert an invalid hex value on blur without emitting', async () => {
      const onChange = vi.fn();
      const onChangeEnd = vi.fn();
      const { user, hexField } = await openHexPicker({ onChange, onChangeEnd });

      await user.clear(hexField);
      await user.type(hexField, 'ZZZ');
      await user.tab();

      expect(hexField).toHaveValue('#3A7FC2');
      expect(onChange).not.toHaveBeenCalled();
      expect(onChangeEnd).not.toHaveBeenCalled();
    });

    it('should default to R, G, and B fields', async () => {
      await openCustomPicker({ defaultValue: '#3A7FC2' });

      expect(screen.getByRole('textbox', { name: 'R' })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'G' })).toBeInTheDocument();
      expect(screen.getByRole('textbox', { name: 'B' })).toBeInTheDocument();
      expect(
        screen.queryByRole('textbox', { name: 'Hex' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('copy to clipboard', () => {
    it('should copy the hex string and show Copied feedback in hex format', async () => {
      const { user } = await openCustomPicker({
        defaultValue: '#1C7E4C',
        customPickerInputFormat: 'hex',
      });

      await user.click(screen.getByRole('button', { name: 'Copy color' }));

      expect(await navigator.clipboard.readText()).toBe('#1C7E4C');
      await screen.findByRole('button', { name: 'Copied' });
    });

    it('should announce the copied color in a status region', async () => {
      const { user } = await openCustomPicker({
        defaultValue: '#1C7E4C',
        customPickerInputFormat: 'hex',
      });

      expect(screen.getByRole('status')).toBeEmptyDOMElement();

      await user.click(screen.getByRole('button', { name: 'Copy color' }));

      expect(await screen.findByRole('status')).toHaveTextContent(
        'Copied #1C7E4C',
      );
    });

    it('should keep announcing the copied value after the color changes', async () => {
      const { user } = await openCustomPicker({
        defaultValue: '#1C7E4C',
        customPickerInputFormat: 'hex',
      });
      const hexField = screen.getByRole('textbox', { name: 'Hex' });

      await user.click(screen.getByRole('button', { name: 'Copy color' }));
      await screen.findByRole('button', { name: 'Copied' });
      await user.clear(hexField);
      await user.type(hexField, 'FF8A00{Enter}');

      expect(hexField).toHaveValue('#FF8A00');
      expect(screen.getByRole('status')).toHaveTextContent('Copied #1C7E4C');
    });

    it('should copy the rgb string in the default rgb format', async () => {
      const { user } = await openCustomPicker({ defaultValue: '#1C7E4C' });

      await user.click(screen.getByRole('button', { name: 'Copy color' }));

      expect(await navigator.clipboard.readText()).toBe('rgb(28, 126, 76)');
    });

    it('should show no feedback when the clipboard write fails', async () => {
      const { user } = await openCustomPicker({ defaultValue: '#1C7E4C' });
      const writeText = vi
        .spyOn(navigator.clipboard, 'writeText')
        .mockRejectedValue(new Error('denied'));
      const execCommand = vi.fn(() => false);

      Object.defineProperty(document, 'execCommand', {
        configurable: true,
        value: execCommand,
      });

      await user.click(screen.getByRole('button', { name: 'Copy color' }));
      Reflect.deleteProperty(document, 'execCommand');

      expect(writeText).toHaveBeenCalledOnce();
      expect(execCommand).toHaveBeenCalledWith('copy');
      expect(
        screen.queryByRole('button', { name: 'Copied' }),
      ).not.toBeInTheDocument();
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
      // The fallback's temporary textarea must not move focus out of the popover.
      expect(screen.getByRole('button', { name: 'Copy color' })).toHaveFocus();
    });
  });

  it('should apply picker class render props when extra controls are enabled', () => {
    setup({
      allowEmptySelection: true,
      classNames: {
        picker: () => 'picker-class',
      },
    });

    expect(screen.getByRole('listbox').parentElement).toHaveClass(
      'picker-class',
    );
  });
});

describe('NoColorButton', () => {
  it('should render', () => {
    const onClick = vi.fn();
    render(<NoColorButton onClick={onClick} />);

    const button = screen.getByLabelText('No color');
    expect(button).toBeInTheDocument();
  });

  it('should reflect the active state', () => {
    const onClick = vi.fn();
    render(<NoColorButton isActive onClick={onClick} />);

    expect(screen.getByLabelText('No color')).toHaveAttribute('data-selected');
  });

  it('should apply the provided className', () => {
    const onClick = vi.fn();
    render(<NoColorButton className='no-color-class' onClick={onClick} />);

    expect(screen.getByLabelText('No color')).toHaveClass('no-color-class');
  });

  it('should call onClick when clicked', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<NoColorButton onClick={onClick} />);

    const button = screen.getByLabelText('No color');
    await user.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('should be disabled when isDisabled is true', () => {
    const onClick = vi.fn();
    render(<NoColorButton isDisabled onClick={onClick} />);

    const button = screen.getByLabelText('No color');
    expect(button).toBeDisabled();
  });
});

describe('CustomColorPicker', () => {
  it('should render with color value', () => {
    const onChange = vi.fn();
    const color = parseColor('#30D27E');
    render(<CustomColorPicker colorValue={color} onChange={onChange} />);

    const button = screen.getByLabelText('Open custom color picker');
    expect(button).toBeInTheDocument();
  });

  it('should apply the provided className', () => {
    const onChange = vi.fn();
    const color = parseColor('#30D27E');
    render(
      <CustomColorPicker
        colorValue={color}
        className='custom-color-class'
        onChange={onChange}
      />,
    );

    expect(screen.getByLabelText('Open custom color picker')).toHaveClass(
      'custom-color-class',
    );
  });

  it('should render with active state', () => {
    const onChange = vi.fn();
    const color = parseColor('#30D27E');
    render(
      <CustomColorPicker
        colorValue={color}
        isActive={true}
        onChange={onChange}
      />,
    );

    const button = screen.getByLabelText('Open custom color picker');
    expect(button).toHaveAttribute('data-selected');
  });

  it('should render without active state', () => {
    const onChange = vi.fn();
    const color = parseColor('#30D27E');
    render(
      <CustomColorPicker
        colorValue={color}
        isActive={false}
        onChange={onChange}
      />,
    );

    const button = screen.getByLabelText('Open custom color picker');
    expect(button).not.toHaveAttribute('data-selected');
  });

  it('should be disabled when isDisabled is true', () => {
    const onChange = vi.fn();
    const color = parseColor('#30D27E');
    render(
      <CustomColorPicker colorValue={color} isDisabled onChange={onChange} />,
    );

    const button = screen.getByLabelText('Open custom color picker');
    expect(button).toBeDisabled();
  });
});
