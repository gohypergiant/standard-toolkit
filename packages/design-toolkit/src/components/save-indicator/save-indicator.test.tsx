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
import { SaveIndicator } from '.';
import type { Status } from './types';

describe('SaveIndicator', () => {
  it('should display with default props', () => {
    render(<SaveIndicator status='pending' />);

    const icon = screen.getByRole('progressbar');
    const message = screen.getByText('Saving...');
    expect(icon).toBeInTheDocument();
    expect(message).toBeInTheDocument();
  });

  it('should display with success status', () => {
    render(<SaveIndicator status='success' />);

    const icon = screen.getByTitle('success');
    const message = screen.getByText('Saved');
    expect(icon).toBeInTheDocument();
    expect(message).toBeInTheDocument();
  });

  it('should display with error status', () => {
    render(<SaveIndicator status='error' />);

    const icon = screen.getByTitle('error');
    const message = screen.getByText('Error');
    expect(icon).toBeInTheDocument();
    expect(message).toBeInTheDocument();
  });

  it('should not display the message when isIconOnly is true', () => {
    render(<SaveIndicator status='pending' isIconOnly />);

    const message = screen.queryByText('Saving...');
    expect(message).not.toBeInTheDocument();
  });

  it('should not render anything when status is idle', () => {
    render(<SaveIndicator status='idle' />);

    const icon = screen.queryByRole('progressbar');
    const message = screen.queryByText('Saving...');
    expect(icon).not.toBeInTheDocument();
    expect(message).not.toBeInTheDocument();
  });

  it.each(['success', 'error', 'pending'])(
    'should display default message for status %s',
    (status) => {
      render(<SaveIndicator status={status as Status} />);
      const message =
        status === 'success'
          ? 'Saved'
          : status === 'error'
            ? 'Error'
            : 'Saving...';
      expect(screen.getByText(message)).toBeInTheDocument();
    },
  );

  it.each([
    { status: 'success', expected: 'Saved' },
    { status: 'error', expected: 'Error' },
    { status: 'pending', expected: 'Saving...' },
  ] as const)(
    'should fall back to the built-in message for status $status when the override is null',
    ({ status, expected }) => {
      const nullMessage = null as unknown as string;

      render(
        <SaveIndicator
          status={status}
          successMessage={nullMessage}
          errorMessage={nullMessage}
          pendingMessage={nullMessage}
        />,
      );

      expect(screen.getByText(expected)).toBeInTheDocument();
    },
  );

  it('should display custom message for status %s', () => {
    const { rerender } = render(
      <SaveIndicator
        status='success'
        successMessage='Custom Saved'
        errorMessage='Custom Error'
        pendingMessage='Custom Saving...'
      />,
    );
    expect(screen.getByText('Custom Saved')).toBeInTheDocument();

    rerender(
      <SaveIndicator
        status='error'
        successMessage='Custom Saved'
        errorMessage='Custom Error'
        pendingMessage='Custom Saving...'
      />,
    );
    expect(screen.getByText('Custom Error')).toBeInTheDocument();

    rerender(
      <SaveIndicator
        status='pending'
        successMessage='Custom Saved'
        errorMessage='Custom Error'
        pendingMessage='Custom Saving...'
      />,
    );
    expect(screen.getByText('Custom Saving...')).toBeInTheDocument();
  });
});
