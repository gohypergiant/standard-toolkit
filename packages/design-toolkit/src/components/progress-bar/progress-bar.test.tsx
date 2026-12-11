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

import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProgressBar } from './index';
import type { ProgressBarProps } from './types';

describe('ProgressBar', () => {
  it('renders the progress bar with default props', () => {
    render(<ProgressBar value={50} />);
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    expect(progressBar).toHaveAttribute('aria-valuenow', '50');
  });

  it('renders the progress bar with a label and percentage', () => {
    render(
      <ProgressBar
        value={75}
        label='Loading...'
        includeLabel
        includeValueLabel
      />,
    );
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    expect(progressBar).toHaveAttribute('aria-valuenow', '75');
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
  });

  it('renders the circular variant of the progress bar', () => {
    render(<ProgressBar value={30} variant='circular' />);
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    expect(progressBar).toHaveAttribute('aria-valuenow', '30');
  });

  it('uses a default accessible name when no label is provided', () => {
    render(<ProgressBar value={50} />);
    expect(screen.getByRole('progressbar')).toHaveAccessibleName('Loading...');
  });

  it('uses the label as the accessible name when provided', () => {
    render(<ProgressBar value={50} label='Uploading...' />);
    expect(screen.getByRole('progressbar')).toHaveAccessibleName(
      'Uploading...',
    );
  });

  it('renders the indeterminate state of the progress bar', () => {
    render(<ProgressBar isIndeterminate />);
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    expect(progressBar).not.toHaveAttribute('aria-valuenow');
  });

  it('renders the indeterminate state of the circular progress bar', () => {
    render(<ProgressBar isIndeterminate variant='circular' />);
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toBeInTheDocument();
    expect(progressBar).not.toHaveAttribute('aria-valuenow');
  });

  it.each([
    'accent',
    'critical',
    'serious',
    'advisory',
    'info',
  ] as ProgressBarProps['color'][])(
    'renders the colors of the progress bar',
    (color) => {
      render(<ProgressBar color={color} />);
      const progressBar = screen.getByRole('progressbar');
      expect(progressBar).toBeInTheDocument();
      expect(progressBar).toHaveAttribute('data-color', color);
    },
  );

  it('should disable animations when a user opts to do so', () => {
    render(<ProgressBar value={50} disableAnimations />);
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).not.toHaveClass('fill');
  });

  it('should not disable animations when isIndeterminate is true, even when the user has opted to disable animations', () => {
    render(<ProgressBar value={50} isIndeterminate disableAnimations />);
    const progressBarContainer = screen.getByRole('progressbar');
    // animation is added to fill, which is a child element
    const progressBarFill =
      within(progressBarContainer).getByTestId('progress-fill');
    expect(progressBarFill).not.toHaveClass('indeterminate');
  });

  it('should apply the correct formatting options when a user adds the currency format prop', () => {
    render(
      <ProgressBar
        value={50}
        format='currency'
        includeLabel
        includeValueLabel
      />,
    );
    const valueText = screen.getByText('$50.00');
    expect(valueText).toBeInTheDocument();
  });

  it('should apply the correct formatting options when a user adds the unit format prop', () => {
    render(
      <ProgressBar
        value={50}
        format='unit'
        unit='megabyte'
        includeLabel
        includeValueLabel
      />,
    );
    const valueText = screen.getByText('50 MB');
    expect(valueText).toBeInTheDocument();
  });

  it('should apply the correct formatting options when a user adds the decimals format prop', () => {
    render(
      <ProgressBar
        value={50}
        format='decimal'
        includeLabel
        includeValueLabel
      />,
    );
    const valueText = screen.getByText('50');
    expect(valueText).toBeInTheDocument();
  });
});
