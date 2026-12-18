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

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ToggleButtonGroup } from '.';

const mockOptions = [
  {
    label: 'Option 1',
    value: 'option1',
    icon: <svg data-testid='icon-option1' />,
  },
  {
    label: 'Option 2',
    value: 'option2',
    icon: <svg data-testid='icon-option2' />,
  },
  {
    label: 'Option 3',
    value: 'option3',
    icon: <svg data-testid='icon-option3' />,
  },
];

describe('ToggleButtonGroup', () => {
  it('should render with default props', () => {
    render(<ToggleButtonGroup options={mockOptions} />);
    expect(screen.getByRole('radiogroup')).toBeInTheDocument();
    expect(screen.getByText('Option 1')).toBeInTheDocument();
    expect(screen.getByText('Option 2')).toBeInTheDocument();
    expect(screen.getByText('Option 3')).toBeInTheDocument();
    expect(screen.getByTestId('icon-option1')).toBeInTheDocument();
    expect(screen.getByTestId('icon-option2')).toBeInTheDocument();
    expect(screen.getByTestId('icon-option3')).toBeInTheDocument();
  });

  it('should render a label only variant', () => {
    const optionsWithoutIcons = mockOptions.map(({ icon, ...rest }) => rest);
    render(<ToggleButtonGroup options={optionsWithoutIcons} />);
    expect(screen.queryAllByTestId(/icon-/)).toHaveLength(0);
  });

  it('should render correctly when isIconOnly is true', () => {
    render(<ToggleButtonGroup options={mockOptions} isIconOnly />);
    expect(screen.getAllByRole('radio')).toHaveLength(mockOptions.length);
    mockOptions.forEach(({ value }) => {
      expect(screen.getByTestId(`icon-${value}`)).toBeInTheDocument();
    });
    mockOptions.forEach(({ label }) => {
      expect(screen.queryByText(label)).not.toBeInTheDocument();
    });
  });

  it('should render correctly when the entire group is disabled', () => {
    render(<ToggleButtonGroup options={mockOptions} isDisabled />);
    mockOptions.forEach(({ label }) => {
      expect(screen.getByRole('radio', { name: label })).toBeDisabled();
    });
  });

  it('should render correctly when individual buttons are disabled', () => {
    const optionsWithDisabled = [
      { value: 'zoom-in', label: 'Zoom in', disabled: true },
      { value: 'zoom-out', label: 'Zoom out' },
      { value: 'zoom-to', label: 'Zoom to' },
    ];
    render(<ToggleButtonGroup options={optionsWithDisabled} />);
    expect(screen.getByRole('radio', { name: 'Zoom in' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Zoom out' })).not.toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Zoom to' })).not.toBeDisabled();
  });
});
