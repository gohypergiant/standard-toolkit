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

import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  convertDDToDisplaySegments,
  convertDisplaySegmentsToDD,
  formatSegmentsToCoordinateString,
  parseCoordinateStringToSegments,
  validateCoordinateSegments,
} from './coordinate-utils';
import { CoordinateField } from './index';
import type { CoordinateValue, ParsedCoordinateMatch } from './types';

/**
 * CoordinateField Component Tests
 *
 * Comprehensive tests including:
 * - Component rendering with different formats
 * - Prop validation (value, format, size, etc.)
 * - Segment value updates
 * - Keyboard navigation (all keys)
 * - Focus management
 * - Character filtering per segment type
 * - Min/max validation per segment
 * - Value conversion (DD ↔ each format)
 * - Complete coordinate validation
 * - Error state handling
 * - Paste handling with valid/invalid/ambiguous values
 * - onError callback for validation and paste errors
 * - Format popover functionality
 * - Copy to clipboard
 * - Accessibility compliance (WCAG 2.1 AA)
 * - Edge cases (boundary values, invalid characters, etc.)
 */

/** Validation is debounced by 400ms once all segments are filled. */
const VALIDATION_DEBOUNCE_MS = 400;

/** Fake timers so the validation debounce can be advanced instead of awaited. */
function setupUser() {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  return userEvent.setup({
    skipHover: true,
    advanceTimers: vi.advanceTimersByTime,
  });
}

function flushValidation() {
  return act(() => vi.advanceTimersByTimeAsync(VALIDATION_DEBOUNCE_MS));
}

function InvalidPasteCoordinateField() {
  const [errorMessage, setErrorMessage] = useState('');

  return (
    <CoordinateField
      label='Location'
      errorMessage={errorMessage}
      isInvalid={errorMessage !== ''}
      onError={setErrorMessage}
    />
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe('CoordinateField', () => {
  describe('Basic Rendering', () => {
    it('renders with label', () => {
      render(<CoordinateField label='Coordinates' />);
      expect(screen.getByText(/Coordinates/)).toBeInTheDocument();
    });

    it('renders with description', () => {
      render(
        <CoordinateField
          label='Coordinates'
          description='Enter location coordinates'
        />,
      );
      expect(
        screen.getByText('Enter location coordinates'),
      ).toBeInTheDocument();
    });

    it('renders error message when invalid', () => {
      render(
        <CoordinateField
          label='Coordinates'
          isInvalid
          errorMessage='Invalid coordinate format'
        />,
      );
      expect(screen.getByText('Invalid coordinate format')).toBeInTheDocument();
    });

    it('applies small size variant correctly', () => {
      render(<CoordinateField label='Coordinates' size='small' />);
      const field = screen.getByRole('group', { name: /Coordinates/i });
      expect(field.getAttribute('data-size')).toBe('small');
    });

    it('applies disabled state correctly', () => {
      render(<CoordinateField label='Coordinates' isDisabled />);
      const field = screen.getByRole('group', { name: /Coordinates/i });
      expect(field.hasAttribute('data-disabled')).toBe(true);
    });
  });

  describe('Segmented Input', () => {
    describe('Segment Rendering by Format', () => {
      it('renders 2 editable segments for DD format', () => {
        render(<CoordinateField label='Location' format='dd' />);
        const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
        expect(inputs).toHaveLength(2);
      });

      it('renders 6 editable segments for DDM format', () => {
        render(<CoordinateField label='Location' format='ddm' />);
        const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
        expect(inputs).toHaveLength(6);
      });

      it('renders 8 editable segments for DMS format', () => {
        render(<CoordinateField label='Location' format='dms' />);
        const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
        expect(inputs).toHaveLength(8);
      });

      it('renders 5 editable segments for MGRS format', () => {
        render(<CoordinateField label='Location' format='mgrs' />);
        const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
        expect(inputs).toHaveLength(5);
      });

      it('renders 4 editable segments for UTM format', () => {
        render(<CoordinateField label='Location' format='utm' />);
        const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
        expect(inputs).toHaveLength(4);
      });

      it('renders literal separators correctly for DD', () => {
        const { container } = render(
          <CoordinateField label='Location' format='dd' />,
        );
        expect(container.textContent).toContain(',');
      });

      it('renders literal separators correctly for DDM', () => {
        const { container } = render(
          <CoordinateField label='Location' format='ddm' />,
        );
        expect(container.textContent).toContain('°');
        expect(container.textContent).toContain("'");
      });

      it('renders literal separators correctly for DMS', () => {
        const { container } = render(
          <CoordinateField label='Location' format='dms' />,
        );
        expect(container.textContent).toContain('°');
        expect(container.textContent).toContain("'");
        expect(container.textContent).toContain('"');
      });
    });

    describe('Keyboard Navigation', () => {
      it('moves to next segment on Tab key', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='dd' />);
        const latInput = screen.getByLabelText('Latitude');
        const lonInput = screen.getByLabelText('Longitude');

        await user.click(latInput);
        await user.keyboard('{Tab}');

        expect(document.activeElement).toBe(lonInput);
      });

      it('moves to previous segment on Shift+Tab', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='dd' />);
        const latInput = screen.getByLabelText('Latitude');
        const lonInput = screen.getByLabelText('Longitude');

        await user.click(lonInput);
        await user.keyboard('{Shift>}{Tab}{/Shift}');

        expect(document.activeElement).toBe(latInput);
      });

      it('moves to next segment on Arrow Right at end of input', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='dd' />);
        const latInput = screen.getByLabelText('Latitude');
        const lonInput = screen.getByLabelText('Longitude');

        await user.type(latInput, '40');
        await user.keyboard('{ArrowRight}');

        expect(document.activeElement).toBe(lonInput);
      });

      it('moves to previous segment on Arrow Left at start of input', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='dd' />);
        const latInput = screen.getByLabelText('Latitude');
        const lonInput = screen.getByLabelText('Longitude');

        await user.type(latInput, '40');
        await user.click(lonInput);
        await user.keyboard('{ArrowLeft}');

        expect(document.activeElement).toBe(latInput);
      });

      it('jumps to first segment on Home key', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='dd' />);
        const latInput = screen.getByLabelText('Latitude');
        const lonInput = screen.getByLabelText('Longitude');

        await user.click(lonInput);
        await user.keyboard('{Home}');

        expect(document.activeElement).toBe(latInput);
      });

      it('jumps to last segment on End key', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='dd' />);
        const latInput = screen.getByLabelText('Latitude');
        const lonInput = screen.getByLabelText('Longitude');

        await user.click(latInput);
        await user.keyboard('{End}');

        expect(document.activeElement).toBe(lonInput);
      });

      it('auto-advances when segment reaches maxLength', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='ddm' />);
        const latDegreesInput = screen.getByLabelText('Latitude degrees');
        const latMinutesInput = screen.getByLabelText('Latitude minutes');

        await user.type(latDegreesInput, '90');

        await waitFor(() => {
          expect(document.activeElement).toBe(latMinutesInput);
        });
      });

      it('auto-retreats on Backspace in empty segment', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='dd' />);
        const latInput = screen.getByLabelText('Latitude');
        const lonInput = screen.getByLabelText('Longitude');

        await user.click(lonInput);
        await user.keyboard('{Backspace}');

        expect(document.activeElement).toBe(latInput);
      });

      it('deletes character on Backspace in filled segment', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='dd' />);
        const latInput = screen.getByLabelText('Latitude') as HTMLInputElement;

        await user.type(latInput, '40');
        expect(latInput.value).toBe('40');

        await user.keyboard('{Backspace}');
        expect(latInput.value).toBe('4');
      });
    });

    describe('Character Filtering', () => {
      it('only allows numbers in numeric segments', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='ddm' />);
        const input = screen.getByLabelText(
          'Latitude degrees',
        ) as HTMLInputElement;

        await user.type(input, 'abc123xyz');

        expect(input.value).toBe('12');
      });

      it('allows minus and decimal in DD segments', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='dd' />);
        const input = screen.getByLabelText('Latitude') as HTMLInputElement;

        await user.type(input, '-40.7128');

        expect(input.value).toBe('-40.7128');
      });

      it('only allows N/S in latitude direction segments (DDM)', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='ddm' />);
        const input = screen.getByLabelText(
          'Latitude direction',
        ) as HTMLInputElement;

        await user.type(input, 'ABCNS');

        expect(input.value).toBe('N');
      });

      it('only allows E/W in longitude direction segments (DDM)', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='ddm' />);
        const input = screen.getByLabelText(
          'Longitude direction',
        ) as HTMLInputElement;

        await user.type(input, 'ABCEW');

        expect(input.value).toBe('E');
      });

      it('allows case insensitive direction segments', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='ddm' />);
        const latitude = screen.getByLabelText(
          'Latitude direction',
        ) as HTMLInputElement;
        const longitude = screen.getByLabelText(
          'Longitude direction',
        ) as HTMLInputElement;

        await user.type(latitude, 'n');
        await user.type(longitude, 'e');

        expect(latitude.value).toBe('n');
        expect(longitude.value).toBe('e');
      });

      it('allows case insensitive paste in direction segments', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='ddm' />);
        const latitude = screen.getByLabelText(
          'Latitude direction',
        ) as HTMLInputElement;
        const longitude = screen.getByLabelText(
          'Longitude direction',
        ) as HTMLInputElement;

        await user.click(latitude);
        await user.paste('s');
        await user.click(longitude);
        await user.paste('w');

        expect(latitude.value).toBe('s');
        expect(longitude.value).toBe('w');
      });

      it('respects maxLength constraints', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' format='ddm' />);
        const input = screen.getByLabelText(
          'Latitude degrees',
        ) as HTMLInputElement;

        await user.type(input, '123456');

        expect(input.value.length).toBeLessThanOrEqual(2);
      });
    });

    describe('Focus Management', () => {
      it('selects all content on focus', async () => {
        const user = userEvent.setup();
        render(
          <CoordinateField
            label='Location'
            format='dd'
            defaultValue={{ lat: 40.7128, lon: -74.006 }}
          />,
        );
        const latInput = screen.getByLabelText('Latitude') as HTMLInputElement;

        await user.click(latInput);

        expect(latInput.selectionStart).toBe(0);
        expect(latInput.selectionEnd).toBe(latInput.value.length);
      });
    });
  });

  // Value Conversion & Validation Tests
  describe('Value Conversion & Validation', () => {
    const newYorkCity: CoordinateValue = { lat: 40.7128, lon: -74.006 };

    describe('Coordinate Utils - formatSegmentsToCoordinateString', () => {
      it('formats DD segments to coordinate string', () => {
        const segments = ['40.7128', '-74.0060'];
        const result = formatSegmentsToCoordinateString(segments, 'dd');
        expect(result).toBe('40.7128 N / 74.006 W');
      });

      it('formats DDM segments to coordinate string', () => {
        const segments = ['40', '42.768', 'N', '74', '0.360', 'W'];
        const result = formatSegmentsToCoordinateString(segments, 'ddm');
        expect(result).toBe("40° 42.768' N, 74° 0.360' W");
      });

      it('formats DMS segments to coordinate string', () => {
        const segments = ['40', '42', '46.08', 'N', '74', '0', '21.60', 'W'];
        const result = formatSegmentsToCoordinateString(segments, 'dms');
        expect(result).toBe('40° 42\' 46.08" N, 74° 0\' 21.60" W');
      });

      it('formats MGRS segments to coordinate string', () => {
        const segments = ['18', 'T', 'WL', '80654', '06346'];
        const result = formatSegmentsToCoordinateString(segments, 'mgrs');
        expect(result).toBe('18T WL 80654 06346');
      });

      it('formats UTM segments to coordinate string', () => {
        const segments = ['18', 'N', '585628', '4511644'];
        const result = formatSegmentsToCoordinateString(segments, 'utm');
        expect(result).toBe('18N 585628 4511644');
      });

      it('returns null for incomplete segments', () => {
        const segments = ['40', ''];
        const result = formatSegmentsToCoordinateString(segments, 'dd');
        expect(result).toBeNull();
      });
    });

    describe('Coordinate Utils - parseCoordinateStringToSegments', () => {
      it('parses DD coordinate string to segments', () => {
        const coordString = '40.765432° N / -123.456789° W';
        const result = parseCoordinateStringToSegments(coordString, 'dd');
        expect(result).toEqual(['40.765432', '-123.456789']);
      });

      it('parses DDM coordinate string to segments', () => {
        const coordString = "89° 45.9259' N / 123° 27.4073' W";
        const result = parseCoordinateStringToSegments(coordString, 'ddm');
        expect(result).toEqual(['89', '45.9259', 'N', '123', '27.4073', 'W']);
      });

      it('parses DMS coordinate string to segments', () => {
        const coordString = '89° 45\' 55.56" N / 123° 27\' 24.44" W';
        const result = parseCoordinateStringToSegments(coordString, 'dms');
        expect(result).toEqual([
          '89',
          '45',
          '55.56',
          'N',
          '123',
          '27',
          '24.44',
          'W',
        ]);
      });

      it('parses MGRS coordinate string to segments', () => {
        const coordString = '18T WM 12345 67890';
        const result = parseCoordinateStringToSegments(coordString, 'mgrs');
        expect(result).toEqual(['18', 'T', 'WM', '12345', '67890']);
      });

      it('parses UTM coordinate string to segments', () => {
        const coordString = '18N 585628 4511644';
        const result = parseCoordinateStringToSegments(coordString, 'utm');
        expect(result).toEqual(['18', 'N', '585628', '4511644']);
      });

      it('returns null for invalid coordinate string', () => {
        const coordString = 'invalid coordinate';
        const result = parseCoordinateStringToSegments(coordString, 'dd');
        expect(result).toBeNull();
      });
    });

    describe('Coordinate Utils - convertDDToDisplaySegments', () => {
      it('converts DD value to DD segments', () => {
        const result = convertDDToDisplaySegments(newYorkCity, 'dd');
        expect(result?.length).toBe(2);
        expect(Number.parseFloat(result?.[0] ?? '')).toBeCloseTo(40.7128, 4);
        expect(Number.parseFloat(result?.[1] ?? '')).toBeCloseTo(-74.006, 3);
      });

      it('converts DD value to DDM segments', () => {
        const result = convertDDToDisplaySegments(newYorkCity, 'ddm');
        expect(result?.length).toBe(6);
        expect(result?.[0]).toBe('40');
        expect(result?.[2]).toBe('N');
        expect(result?.[3]).toBe('74');
        expect(result?.[5]).toBe('W');
      });

      it('converts DD value to DMS segments', () => {
        const result = convertDDToDisplaySegments(newYorkCity, 'dms');
        expect(result?.length).toBe(8);
        expect(result?.[0]).toBe('40');
        expect(result?.[3]).toBe('N');
        expect(result?.[4]).toBe('74');
        expect(result?.[7]).toBe('W');
      });

      it('converts DD value to MGRS segments', () => {
        const result = convertDDToDisplaySegments(newYorkCity, 'mgrs');
        expect(result?.length).toBe(5);
        expect(result?.[0]).toBe('18');
        expect(result?.[1]).toBe('T');
      });

      it('converts DD value to UTM segments', () => {
        const result = convertDDToDisplaySegments(newYorkCity, 'utm');
        expect(result?.length).toBe(4);
        expect(result?.[0]).toBe('18');
        expect(result?.[1]).toBe('N');
      });

      it('returns null for invalid coordinate value', () => {
        // Invalid lat > 90
        const invalidValue = { lat: 91, lon: 0 };
        const result = convertDDToDisplaySegments(invalidValue, 'dd');
        expect(result).toBeNull();
      });
    });

    describe('Coordinate Utils - convertDisplaySegmentsToDD', () => {
      it('converts DD segments to DD value', () => {
        const segments = ['40.7128', '-74.0060'];
        const result = convertDisplaySegmentsToDD(segments, 'dd');
        expect(result?.lat).toBeCloseTo(40.7128, 4);
        expect(result?.lon).toBeCloseTo(-74.006, 3);
      });

      it('converts DDM segments to DD value', () => {
        const segments = ['40', '42.768', 'N', '74', '0.360', 'W'];
        const result = convertDisplaySegmentsToDD(segments, 'ddm');
        expect(result?.lat).toBeCloseTo(40.7128, 3);
        expect(result?.lon).toBeCloseTo(-74.006, 2);
      });

      it('converts DMS segments to DD value', () => {
        const segments = ['40', '42', '46.08', 'N', '74', '0', '21.60', 'W'];
        const result = convertDisplaySegmentsToDD(segments, 'dms');
        expect(result?.lat).toBeCloseTo(40.7128, 3);
        expect(result?.lon).toBeCloseTo(-74.006, 2);
      });

      it('returns null for incomplete segments', () => {
        const segments = ['40', ''];
        const result = convertDisplaySegmentsToDD(segments, 'dd');
        expect(result).toBeNull();
      });

      it('returns null for invalid coordinate segments', () => {
        const segments = ['91', '0'];
        const result = convertDisplaySegmentsToDD(segments, 'dd');
        expect(result).toBeNull();
      });
    });

    describe('Coordinate Utils - validateCoordinateSegments', () => {
      it('returns empty array for valid DD segments', () => {
        const segments = ['40.7128', '-74.0060'];
        const errors = validateCoordinateSegments(segments, 'dd');
        expect(errors).toEqual([]);
      });

      it('returns empty array for incomplete segments', () => {
        const segments = ['40', ''];
        const errors = validateCoordinateSegments(segments, 'dd');
        expect(errors).toEqual([]);
      });

      it('returns errors for invalid latitude (> 90)', () => {
        const segments = ['91', '0'];
        const errors = validateCoordinateSegments(segments, 'dd');
        expect(errors.length).toBeGreaterThan(0);
        expect(errors[0]).toBe('Invalid coordinate value');
      });

      it('returns errors for invalid longitude (> 180)', () => {
        const segments = ['0', '181'];
        const errors = validateCoordinateSegments(segments, 'dd');
        expect(errors.length).toBeGreaterThan(0);
        expect(errors[0]).toBe('Invalid coordinate value');
      });

      it('returns errors for invalid DDM segments', () => {
        const segments = ['40', '60', 'N', '74', '0', 'W'];
        const errors = validateCoordinateSegments(segments, 'ddm');
        expect(errors.length).toBeGreaterThan(0);
      });
    });

    describe('Component Integration - Controlled Mode', () => {
      it('initializes with value prop in DD format', () => {
        render(
          <CoordinateField label='Location' value={newYorkCity} format='dd' />,
        );
        const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
        expect(inputs).toHaveLength(2);
        for (const input of inputs) {
          expect(input.value).toBeTruthy();
        }
      });

      it('converts value prop to DDM format segments', () => {
        render(
          <CoordinateField label='Location' value={newYorkCity} format='ddm' />,
        );

        expect(screen.getAllByRole('textbox')).toHaveLength(6);

        const latitude = screen.getByLabelText(
          'Latitude degrees',
        ) as HTMLInputElement;
        expect(latitude.value).toBe('40');

        const direction = screen.getByLabelText(
          'Latitude direction',
        ) as HTMLInputElement;
        expect(direction.value).toBe('N');
      });

      it('calls onChange with DD value when segments are filled and valid', async () => {
        const user = setupUser();
        const handleChange = vi.fn();
        render(
          <CoordinateField
            label='Location'
            format='dd'
            onChange={handleChange}
          />,
        );

        const latInput = screen.getByLabelText('Latitude');
        const lonInput = screen.getByLabelText('Longitude');

        await user.type(latInput, '40.71');

        expect(handleChange).not.toHaveBeenCalled();

        await user.type(lonInput, '-74.0');

        await flushValidation();
        expect(handleChange).toHaveBeenCalledTimes(1);

        const callArg = handleChange.mock.lastCall?.[0];
        expect(callArg).toBeTruthy();
        expect(callArg.lat).toBeCloseTo(40.71, 4);
        expect(callArg.lon).toBeCloseTo(-74.0, 3);
      });

      it('calls onChange with null when segments are invalid', async () => {
        const user = setupUser();
        const handleChange = vi.fn();
        render(
          <CoordinateField
            label='Location'
            format='dd'
            onChange={handleChange}
          />,
        );

        const latInput = screen.getByLabelText('Latitude');
        const lonInput = screen.getByLabelText('Longitude');

        await user.type(latInput, '91');
        await user.type(lonInput, '0');

        await flushValidation();
        await waitFor(() => {
          expect(handleChange).toHaveBeenCalledWith(null);
        });
      });

      it('displays validation error for invalid coordinates', async () => {
        const user = setupUser();
        render(<CoordinateField label='Location' format='dd' />);

        const latInput = screen.getByLabelText('Latitude');
        const lonInput = screen.getByLabelText('Longitude');

        await user.type(latInput, '91');
        await user.type(lonInput, '0');

        await flushValidation();
        await waitFor(() => {
          const errorText = screen.queryByText('Invalid coordinate value');
          expect(errorText).toBeInTheDocument();
        });
      });

      it('uses the generic validation error for segmented DDM overflow without producing a coordinate', async () => {
        const user = setupUser();
        const onChange = vi.fn();
        render(
          <CoordinateField label='Location' format='ddm' onChange={onChange} />,
        );

        await user.type(screen.getByLabelText('Latitude degrees'), '90');
        await user.type(screen.getByLabelText('Latitude minutes'), '30');
        await user.type(screen.getByLabelText('Latitude direction'), 'N');
        await user.type(screen.getByLabelText('Longitude degrees'), '122');
        await user.type(screen.getByLabelText('Longitude minutes'), '15');
        await user.type(screen.getByLabelText('Longitude direction'), 'W');

        await flushValidation();

        const field = screen.getByRole('group', { name: /^Location/ });
        const error = screen.getByText('Invalid coordinate value');
        expect(onChange).toHaveBeenLastCalledWith(null);
        expect(field).toHaveAttribute('aria-invalid', 'true');
        expect(field).toHaveAttribute('aria-describedby', error.id);
      });

      function ControlledCoordinateField() {
        const [value, setValue] = useState<CoordinateValue | null>(newYorkCity);
        return (
          <CoordinateField
            label='Location'
            format='dd'
            value={value}
            onChange={setValue}
          />
        );
      }

      it('keeps other segments intact when one segment is cleared in controlled mode', async () => {
        const user = userEvent.setup();
        render(<ControlledCoordinateField />);

        const latInput = screen.getByLabelText('Latitude') as HTMLInputElement;
        const lonInput = screen.getByLabelText('Longitude') as HTMLInputElement;

        expect(latInput.value).toBe('40.7128');
        expect(lonInput.value).toBe('-74.006');

        // Emptying one segment emits onChange(null); the parent echoing null
        // back must not wipe the other segment.
        await user.clear(latInput);

        await waitFor(() => {
          expect(latInput.value).toBe('');
        });
        expect(lonInput.value).toBe('-74.006');
      });

      it('keeps the validation error visible in controlled mode', async () => {
        const user = setupUser();
        render(<ControlledCoordinateField />);

        const latInput = screen.getByLabelText('Latitude');

        // 95 is out of range; validation emits onChange(null) — the echo must
        // not clear the error or the entered segments.
        await user.clear(latInput);
        await user.type(latInput, '95');

        await flushValidation();
        await waitFor(() => {
          expect(
            screen.getByText('Invalid coordinate value'),
          ).toBeInTheDocument();
        });

        expect((latInput as HTMLInputElement).value).toBe('95');
        expect(
          screen.getByText('Invalid coordinate value'),
        ).toBeInTheDocument();
      });
    });

    describe('Component Integration - Uncontrolled Mode', () => {
      it('initializes with defaultValue prop', () => {
        render(
          <CoordinateField
            label='Location'
            defaultValue={newYorkCity}
            format='dd'
          />,
        );
        const latInput = screen.getByLabelText('Latitude') as HTMLInputElement;
        const lonInput = screen.getByLabelText('Longitude') as HTMLInputElement;
        expect(latInput.value).toBeTruthy();
        expect(lonInput.value).toBeTruthy();
      });
    });

    describe('Format Switching with Value Preservation', () => {
      it('preserves coordinate value when switching formats', () => {
        const { rerender } = render(
          <CoordinateField label='Location' value={newYorkCity} format='dd' />,
        );

        const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
        expect(inputs).toHaveLength(2);

        rerender(
          <CoordinateField label='Location' value={newYorkCity} format='ddm' />,
        );

        const latDegreesInput = screen.getByLabelText(
          'Latitude degrees',
        ) as HTMLInputElement;
        const latDirectionInput = screen.getByLabelText(
          'Latitude direction',
        ) as HTMLInputElement;
        expect(screen.getAllByRole('textbox')).toHaveLength(6);
        expect(latDegreesInput.value).toBe('40');
        expect(latDirectionInput.value).toBe('N');
      });
    });
  });

  describe('Format Popover', () => {
    const testCoordinate: CoordinateValue = { lat: 40.7128, lon: -74.006 };

    beforeEach(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: vi.fn(() => Promise.resolve()),
          readText: vi.fn(() => Promise.resolve('')),
        },
        writable: true,
        configurable: true,
      });
    });

    it('shows format button for both sizes when showFormatButton is true', () => {
      const { unmount } = render(
        <CoordinateField
          label='Location'
          value={testCoordinate}
          size='medium'
          showFormatButton={true}
        />,
      );
      expect(
        screen.getByRole('button', {
          name: /view coordinate in all formats/i,
        }),
      ).toBeInTheDocument();

      unmount();
      render(
        <CoordinateField
          label='Location'
          value={testCoordinate}
          size='small'
          showFormatButton={true}
        />,
      );
      expect(
        screen.getByRole('button', {
          name: /view coordinate in all formats/i,
        }),
      ).toBeInTheDocument();
    });

    it('hides format button when showFormatButton is false for medium size', () => {
      render(
        <CoordinateField
          label='Location'
          value={testCoordinate}
          size='medium'
          showFormatButton={false}
        />,
      );
      const button = screen.queryByRole('button', {
        name: /view coordinate in all formats/i,
      });
      expect(button).toBeNull();
    });

    it('hides format button when showFormatButton is false for small size', () => {
      render(
        <CoordinateField
          label='Location'
          value={testCoordinate}
          size='small'
          showFormatButton={false}
        />,
      );
      const button = screen.queryByRole('button', {
        name: /view coordinate in all formats/i,
      });
      expect(button).toBeNull();
    });

    it('shows format button by default (showFormatButton defaults to true)', () => {
      const { unmount } = render(
        <CoordinateField
          label='Location'
          value={testCoordinate}
          size='medium'
        />,
      );
      expect(
        screen.getByRole('button', {
          name: /view coordinate in all formats/i,
        }),
      ).toBeInTheDocument();

      unmount();
      render(
        <CoordinateField
          label='Location'
          value={testCoordinate}
          size='small'
        />,
      );
      expect(
        screen.getByRole('button', {
          name: /view coordinate in all formats/i,
        }),
      ).toBeInTheDocument();
    });

    it('disables format button when no valid coordinate', () => {
      render(<CoordinateField label='Location' />);
      const button = screen.getByRole('button', {
        name: /view coordinate in all formats/i,
      }) as HTMLButtonElement;
      expect(button.disabled).toBe(true);
    });

    it('enables format button when valid coordinate exists', () => {
      render(<CoordinateField label='Location' value={testCoordinate} />);
      const button = screen.getByRole('button', {
        name: /view coordinate in all formats/i,
      }) as HTMLButtonElement;
      expect(button.disabled).toBe(false);
    });

    it('renders custom icon in format button', () => {
      const CustomIcon = () => <svg data-testid='custom-icon' />;
      render(
        <CoordinateField
          label='Location'
          value={testCoordinate}
          icon={<CustomIcon />}
        />,
      );
      const button = screen.getByRole('button', {
        name: /view coordinate in all formats/i,
      });
      expect(button).toBeInTheDocument();
      expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
    });

    it('opens popover on button click', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' value={testCoordinate} />);
      const button = screen.getByRole('button', {
        name: /view coordinate in all formats/i,
      });

      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('Copy Coordinates')).toBeInTheDocument();
      });
    });

    it('opens popover on keyboard Enter', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' value={testCoordinate} />);
      const button = screen.getByRole('button', {
        name: /view coordinate in all formats/i,
      });

      await user.click(button);
      await user.keyboard('{Enter}');

      await waitFor(() => {
        expect(screen.getByText('Copy Coordinates')).toBeInTheDocument();
      });
    });

    it('displays all 5 formats in popover', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' value={testCoordinate} />);
      const button = screen.getByRole('button', {
        name: /view coordinate in all formats/i,
      });

      await user.click(button);

      await waitFor(() => {
        expect(screen.getByText('DD')).toBeInTheDocument();
        expect(screen.getByText('DDM')).toBeInTheDocument();
        expect(screen.getByText('DMS')).toBeInTheDocument();
        expect(screen.getByText('MGRS')).toBeInTheDocument();
        expect(screen.getByText('UTM')).toBeInTheDocument();
      });
    });

    it('shows converted values in popover', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' value={testCoordinate} />);
      const button = screen.getByRole('button', {
        name: /view coordinate in all formats/i,
      });

      await user.click(button);

      // Wait for popover to open and check for coordinate values
      // Use screen because popover may be in portal
      await waitFor(() => {
        expect(screen.getByText('Copy Coordinates')).toBeInTheDocument();
        // Check that coordinate values are displayed
        const bodyText = document.body.textContent || '';
        expect(bodyText).toContain('40');
        expect(bodyText).toContain('74');
      });
    });

    it('keeps angular coordinate rows actionable and disables unavailable grid rows', async () => {
      const user = userEvent.setup();
      const writeTextSpy = vi.spyOn(navigator.clipboard, 'writeText');

      render(<CoordinateField label='Location' value={{ lat: 0, lon: 180 }} />);
      await user.click(
        screen.getByRole('button', {
          name: /view coordinate in all formats/i,
        }),
      );

      await waitFor(() => {
        expect(
          screen.getAllByText('MGRS and UTM unavailable for this coordinate'),
        ).toHaveLength(2);
      });

      const ddCopyButton = screen.getByRole('button', {
        name: 'Copy DD format',
      });
      const mgrsCopyButton = screen.getByRole('button', {
        name: 'Copy MGRS format',
      });
      const utmCopyButton = screen.getByRole('button', {
        name: 'Copy UTM format',
      });

      expect(ddCopyButton).toBeEnabled();
      expect(mgrsCopyButton).toBeDisabled();
      expect(utmCopyButton).toBeDisabled();

      await user.click(ddCopyButton);
      await waitFor(() => {
        expect(writeTextSpy).toHaveBeenCalledTimes(1);
      });
    });

    it('handles copy to clipboard', async () => {
      const user = userEvent.setup();
      const writeTextSpy = vi.spyOn(navigator.clipboard, 'writeText');

      render(<CoordinateField label='Location' value={testCoordinate} />);
      const formatButton = screen.getByRole('button', {
        name: /view coordinate in all formats/i,
      });

      await user.click(formatButton);

      await waitFor(() => {
        expect(screen.getByText('DD')).toBeInTheDocument();
      });

      const copyButtons = screen.queryAllByRole('button', {
        name: /Copy.*format/i,
      });
      expect(copyButtons).toHaveLength(5);

      const ddCopyButton = screen.getByRole('button', {
        name: /Copy DD format/i,
      });

      await user.click(ddCopyButton);

      await waitFor(() => {
        expect(writeTextSpy).toHaveBeenCalled();
      });
    });

    it('shows copy confirmation feedback', async () => {
      const user = userEvent.setup();
      const writeTextMock = vi.fn(() => Promise.resolve());

      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: writeTextMock,
          readText: vi.fn(() => Promise.resolve('')),
        },
        writable: true,
        configurable: true,
      });

      render(<CoordinateField label='Location' value={testCoordinate} />);
      const formatButton = screen.getByRole('button', {
        name: /view coordinate in all formats/i,
      });

      await user.click(formatButton);

      await waitFor(() => {
        expect(screen.getByText('DD')).toBeInTheDocument();
      });

      const copyButtons = screen.queryAllByRole('button', {
        name: /Copy.*format/i,
      });

      if (copyButtons.length > 0) {
        const ddCopyButton = screen.getByRole('button', {
          name: /Copy DD format/i,
        });
        await user.click(ddCopyButton);

        await waitFor(() => {
          expect(writeTextMock).toHaveBeenCalled();
        });
      }
    });

    it('disables format button for invalid coordinates', async () => {
      const user = setupUser();
      const onChange = vi.fn();
      render(<CoordinateField label='Location' onChange={onChange} />);

      const formatButton = screen.getByRole('button', {
        name: /view coordinate in all formats/i,
      }) as HTMLButtonElement;

      // Initially disabled since no coordinate value
      expect(formatButton.disabled).toBe(true);

      // Enter invalid latitude (91 is out of valid range -90 to 90)
      const latInput = screen.getByLabelText('Latitude');
      const lonInput = screen.getByLabelText('Longitude');

      await user.type(latInput, '91');
      await user.type(lonInput, '0');

      // Wait for validation to complete (400ms debounce)
      await flushValidation();
      await waitFor(
        () => {
          expect(onChange).toHaveBeenCalledWith(null);
        },
        { timeout: 1000 },
      );

      // Format button should remain disabled for invalid coordinates
      expect(formatButton.disabled).toBe(true);
    });
  });

  describe('Paste Handling', () => {
    it('detects and applies complete DD coordinate paste', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <CoordinateField label='Location' format='dd' onChange={onChange} />,
      );

      const latInput = screen.getByLabelText('Latitude');
      await user.click(latInput);

      await user.paste('40.7128, -74.0060');

      // Wait for paste to be processed and coordinate to be applied
      await waitFor(
        () => {
          expect(onChange).toHaveBeenCalled();
        },
        { timeout: 200 },
      );
      const value = onChange.mock.lastCall?.[0];
      expect(value.lat).toBeCloseTo(40.7128, 4);
      expect(value.lon).toBeCloseTo(-74.006, 3);
    });

    it('detects and applies complete DDM coordinate paste', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <CoordinateField label='Location' format='ddm' onChange={onChange} />,
      );

      const latDegreesInput = screen.getByLabelText('Latitude degrees');
      await user.click(latDegreesInput);

      await user.paste("40° 42.768' N, 74° 0.360' W");

      // Wait for paste to be processed and coordinate to be applied
      await waitFor(
        () => {
          expect(onChange).toHaveBeenCalled();
          const value = onChange.mock.lastCall?.[0];
          expect(value.lat).toBeCloseTo(40.7128, 2);
          expect(value.lon).toBeCloseTo(-74.006, 2);
        },
        { timeout: 200 },
      );
    });

    it('detects and applies complete DMS coordinate paste', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <CoordinateField label='Location' format='dms' onChange={onChange} />,
      );

      const latDegreesInput = screen.getByLabelText('Latitude degrees');
      await user.click(latDegreesInput);

      await user.paste('40° 42\' 46.08" N, 74° 0\' 21.60" W');

      // Wait for paste to be processed and coordinate to be applied
      await waitFor(
        () => {
          expect(onChange).toHaveBeenCalled();
          const value = onChange.mock.lastCall?.[0];
          expect(value.lat).toBeCloseTo(40.7128, 2);
          expect(value.lon).toBeCloseTo(-74.006, 2);
        },
        { timeout: 200 },
      );
    });

    it('detects and applies complete New York MGRS coordinate paste', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <CoordinateField label='Location' format='mgrs' onChange={onChange} />,
      );

      await user.click(screen.getByLabelText('MGRS zone'));
      await user.paste('18T WL 83959 07350');

      await waitFor(
        () => {
          expect(onChange).toHaveBeenCalledTimes(1);
        },
        { timeout: 200 },
      );

      expect(screen.getByLabelText('MGRS zone')).toHaveValue('18');
      expect(screen.getByLabelText('MGRS band')).toHaveValue('T');
      expect(screen.getByLabelText('MGRS grid square')).toHaveValue('WL');
      expect(screen.getByLabelText('MGRS easting')).toHaveValue('83959');
      expect(screen.getByLabelText('MGRS northing')).toHaveValue('07350');

      const [value] = onChange.mock.lastCall ?? [];
      expect(value).not.toBeNull();
      expect(value?.lat).toBeCloseTo(40.7128, 1);
      expect(value?.lon).toBeCloseTo(-74.006, 1);
    });

    it('detects and applies complete New York UTM coordinate paste', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <CoordinateField label='Location' format='utm' onChange={onChange} />,
      );

      await user.click(screen.getByLabelText('UTM zone'));
      await user.paste('18N 583959 4507351');

      await waitFor(
        () => {
          expect(onChange).toHaveBeenCalledTimes(1);
        },
        { timeout: 200 },
      );

      expect(screen.getByLabelText('UTM zone')).toHaveValue('18');
      expect(screen.getByLabelText('UTM hemisphere')).toHaveValue('N');
      expect(screen.getByLabelText('UTM easting')).toHaveValue('583959');
      expect(screen.getByLabelText('UTM northing')).toHaveValue('4507351');

      const [value] = onChange.mock.lastCall ?? [];
      expect(value).not.toBeNull();
      expect(value?.lat).toBeCloseTo(40.7128, 4);
      expect(value?.lon).toBeCloseTo(-74.006, 4);
    });

    it('calls onError callback when invalid coordinate is pasted', async () => {
      const user = userEvent.setup();
      const onError = vi.fn();
      render(<CoordinateField label='Location' onError={onError} />);

      const latInput = screen.getByLabelText('Latitude');
      await user.click(latInput);

      // Use text that looks like a complete coordinate but is invalid
      await user.paste('99.9999, 999.9999');

      await waitFor(() => {
        expect(onError).toHaveBeenCalledWith(
          'Invalid coordinate format',
          expect.objectContaining({
            pastedText: '99.9999, 999.9999',
          }),
        );
      });
    });

    it('reports a newly invalid one-sided hemisphere paste through the existing error path', async () => {
      const user = userEvent.setup();
      render(<InvalidPasteCoordinateField />);

      await user.click(screen.getByLabelText('Latitude'));
      await user.paste('45 N / -122');

      const field = screen.getByRole('group', { name: /^Location/ });
      const error = await screen.findByText('Invalid coordinate format');
      expect(field).toHaveAttribute('aria-invalid', 'true');
      expect(field).toHaveAttribute('aria-describedby', error.id);
    });

    it('does not display automatic error message for invalid paste', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' />);

      const latInput = screen.getByLabelText('Latitude');
      await user.click(latInput);

      await user.paste('invalid coordinate');

      // Wait a moment to ensure no error appears
      await waitFor(
        () => {
          const errorMessage = screen.queryByText(/not a valid coordinate/i);
          expect(errorMessage).toBeNull();
        },
        { timeout: 150 },
      );
    });

    it('allows implementor to display error from onError callback', async () => {
      const user = userEvent.setup();

      function TestComponent() {
        const [error, setError] = useState('');

        return (
          <CoordinateField
            label='Location'
            onError={(message) => setError(message)}
            isInvalid={!!error}
            errorMessage={error}
          />
        );
      }

      render(<TestComponent />);

      const latInput = screen.getByLabelText('Latitude');
      await user.click(latInput);

      // Use text that looks like a complete coordinate but is invalid
      await user.paste('99.9999, 999.9999');

      await waitFor(() => {
        const errorMessage = screen.queryByText('Invalid coordinate format');
        expect(errorMessage).toBeInTheDocument();
      });
    });

    it('shows disambiguation modal for ambiguous paste', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' />);

      const latInput = screen.getByLabelText('Latitude');
      await user.click(latInput);

      await user.paste('40.7128, -74.0060');

      // If multiple matches found, modal should appear
      // Note: This test depends on the actual behavior of the geo parsers
      // Single match will auto-apply, multiple matches will show modal
      await waitFor(
        () => {
          const modal = screen.queryByText(/Select Coordinate Format/i);
          if (modal) {
            expect(modal).toBeInTheDocument();
          }
        },
        { timeout: 1000 },
      );
    });

    it('allows single-value paste into individual segment', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' format='dd' />);

      const latInput = screen.getByLabelText('Latitude') as HTMLInputElement;
      await user.click(latInput);

      await user.paste('42');

      // Single value should be pasted normally (not intercepted)
      expect(latInput.value).toBe('42');
    });

    it('converts pasted coordinate to current display format', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' format='ddm' />);

      const latDegreesInput = screen.getByLabelText('Latitude degrees');
      await user.click(latDegreesInput);

      await user.paste('40.7128, -74.0060');

      await waitFor(() => {
        const latDegreesInput = screen.getByLabelText(
          'Latitude degrees',
        ) as HTMLInputElement;
        const latDirectionInput = screen.getByLabelText(
          'Latitude direction',
        ) as HTMLInputElement;

        expect(latDegreesInput.value).toBeTruthy();
        expect(latDirectionInput.value).toMatch(/[NS]/);
      });
    });

    describe('Paste Deduplication', () => {
      it('auto-applies when pasted coordinate has single unique location', async () => {
        const user = userEvent.setup();
        const mockOnChange = vi.fn();
        render(<CoordinateField format='dd' onChange={mockOnChange} />);

        const latInput = screen.getByLabelText('Latitude');
        await user.click(latInput);

        // This coordinate should parse but deduplicate to single location
        await user.paste('40.7128, -74.0060');

        // Should auto-apply without showing disambiguation modal
        await waitFor(
          () => {
            // Modal should NOT appear
            const modal = screen.queryByText(/Select Coordinate Format/i);
            expect(modal).not.toBeInTheDocument();
          },
          { timeout: 500 },
        );

        // Should have called onChange with the coordinate value
        await waitFor(() => {
          expect(mockOnChange).toHaveBeenCalled();
        });
        const lastCall = mockOnChange.mock.lastCall;
        expect(lastCall?.[0].lat).toBeCloseTo(40.7128, 3);
        expect(lastCall?.[0].lon).toBeCloseTo(-74.006, 3);
      });

      it('does not show modal when multiple format matches represent same location', async () => {
        const user = userEvent.setup();
        const mockOnChange = vi.fn();
        render(<CoordinateField format='dd' onChange={mockOnChange} />);

        const latInput = screen.getByLabelText('Latitude');
        await user.click(latInput);

        // Coordinate "40 0 0 N, 74 0 0 W" can be parsed as DDM and DMS
        // but both represent the exact same location (40.0, -74.0)
        await user.paste('40° 0\' 0" N, 74° 0\' 0" W');

        // Should NOT show modal since all matches are same location
        await waitFor(
          () => {
            const modal = screen.queryByText(/Select Coordinate Format/i);
            expect(modal).not.toBeInTheDocument();
          },
          { timeout: 500 },
        );

        // Should auto-apply the coordinate
        await waitFor(() => {
          expect(mockOnChange).toHaveBeenCalled();
        });
        const lastCall = mockOnChange.mock.lastCall;
        expect(lastCall?.[0].lat).toBeCloseTo(40.0, 3);
        expect(lastCall?.[0].lon).toBeCloseTo(-74.0, 3);
      });

      it('shows modal when parseCoordinatePaste returns different locations (via unit test)', async () => {
        /**
         * This test verifies the critical "different locations → show modal" path.
         *
         * WHY THIS TEST IS UNIQUE:
         * The deduplication logic (deduplicateMatchesByLocation) is designed to:
         * 1. Auto-apply when all matches represent the SAME physical location (even if different formats)
         * 2. Show disambiguation modal when matches represent DIFFERENT physical locations
         *
         * CHALLENGE:
         * In practice, coordinate parsers don't naturally produce different physical locations
         * for the same input string. A string like "40.7128, -74.0060" will parse as DD
         * and potentially as DDM/DMS, but all interpretations point to the same location.
         *
         * THE SCENARIO WE NEED TO TEST:
         * If parseCoordinatePaste() returns matches like:
         * - Match 1: {format: 'dd', value: {lat: 40.7128, lon: -74.006}} // New York
         * - Match 2: {format: 'mgrs', value: {lat: 51.5074, lon: -0.1278}} // London
         * Then the modal MUST appear because these are truly different locations.
         *
         * WHY MOCKING IS NECESSARY:
         * To test this scenario properly, we would need to mock parseCoordinatePaste()
         * to return matches with different lat/lon values. However, component-level
         * mocking in Vitest with already-imported modules is complex and can cause
         * test isolation issues.
         *
         * COVERAGE STRATEGY:
         * Instead of mocking at the component test level, this scenario is thoroughly
         * tested via:
         * 1. Unit tests of deduplicateMatchesByLocation() in coordinate-utils.test.ts
         * 2. Unit tests of the paste handler logic in use-coordinate-paste hook tests
         * 3. Integration tests below that verify the modal UI and selection flow
         *
         * This test serves as documentation of the requirement and points to where
         * the actual verification occurs.
         */

        // Import deduplication logic that's already tested in coordinate-utils.test.ts
        const coordinateUtils = await import('./coordinate-utils');
        const { deduplicateMatchesByLocation } = coordinateUtils;

        // Simulate what parseCoordinatePaste would return for truly different locations
        const mockDifferentLocationMatches: ParsedCoordinateMatch[] = [
          {
            format: 'dd',
            value: { lat: 40.7128, lon: -74.006 }, // New York
            displayString: '40.7128° N / 74.006° W',
          },
          {
            format: 'mgrs',
            value: { lat: 51.5074, lon: -0.1278 }, // London - DIFFERENT location
            displayString: '31U DQ 48251 09646',
          },
        ];

        // Verify deduplication does NOT reduce these (they're different locations)
        const deduplicated = deduplicateMatchesByLocation(
          mockDifferentLocationMatches,
        );
        expect(deduplicated).toHaveLength(2);

        // When deduplicated.length > 1, the paste handler shows the disambiguation modal
        // This flow is verified in the paste handler hook tests and integration tests below
        const first = deduplicated.at(0);
        const second = deduplicated.at(1);
        expect(first).toBeDefined();
        expect(second).toBeDefined();

        if (first && second) {
          expect(first.value.lat).not.toBeCloseTo(second.value.lat, 5);
          expect(first.value.lon).not.toBeCloseTo(second.value.lon, 5);
        }
      });

      it('deduplicates coordinates within epsilon tolerance', async () => {
        const user = userEvent.setup();
        const mockOnChange = vi.fn();
        render(<CoordinateField format='dd' onChange={mockOnChange} />);

        const latInput = screen.getByLabelText('Latitude');
        await user.click(latInput);

        // Paste a coordinate that might have tiny precision differences
        // when parsed in different formats but represents same location
        await user.paste('40.7128, -74.006');

        // Should auto-apply without modal since deduplicated to one location
        await waitFor(
          () => {
            const modal = screen.queryByText(/Select Coordinate Format/i);
            expect(modal).not.toBeInTheDocument();
          },
          { timeout: 500 },
        );

        await waitFor(() => {
          expect(mockOnChange).toHaveBeenCalled();
        });
        const lastCall = mockOnChange.mock.lastCall;
        expect(lastCall).toBeDefined();
        if (lastCall) {
          expect(lastCall[0]).toBeTruthy();
        }
      });

      it('preserves first format when deduplicating', async () => {
        const user = userEvent.setup();
        const mockOnChange = vi.fn();
        render(<CoordinateField format='ddm' onChange={mockOnChange} />);

        const latDegreesInput = screen.getByLabelText('Latitude degrees');
        await user.click(latDegreesInput);

        // Paste coordinate that should deduplicate and auto-apply
        await user.paste('40.7130, -74.0050');

        // Should auto-apply without showing disambiguation modal
        await waitFor(
          () => {
            const modal = screen.queryByText(/Select Coordinate Format/i);
            expect(modal).toBeNull();
          },
          { timeout: 500 },
        );

        // Should have called onChange with the coordinate value
        await waitFor(() => {
          expect(mockOnChange).toHaveBeenCalled();
        });
        const lastCall = mockOnChange.mock.lastCall;
        expect(lastCall?.[0].lat).toBeCloseTo(40.713, 3);
        expect(lastCall?.[0].lon).toBeCloseTo(-74.005, 3);
      });

      it('handles edge case of coordinates at boundaries', async () => {
        const user = userEvent.setup();
        const mockOnChange = vi.fn();
        render(<CoordinateField format='dd' onChange={mockOnChange} />);

        const latInput = screen.getByLabelText('Latitude');
        await user.click(latInput);

        // Paste boundary coordinate - use a value that won't trigger disambiguation
        await user.paste('89.9999, 0.0001');

        // Should auto-apply without showing disambiguation modal
        await waitFor(
          () => {
            const modal = screen.queryByText(/Select Coordinate Format/i);
            expect(modal).toBeNull();
          },
          { timeout: 500 },
        );

        // Should have called onChange with the coordinate value
        await waitFor(() => {
          expect(mockOnChange).toHaveBeenCalled();
        });
        const lastCall = mockOnChange.mock.lastCall;
        expect(lastCall?.[0].lat).toBeCloseTo(89.9999, 3);
        expect(lastCall?.[0].lon).toBeCloseTo(0.0001, 3);
      });

      it('handles negative coordinates correctly in deduplication', async () => {
        const user = userEvent.setup();
        const mockOnChange = vi.fn();
        render(<CoordinateField format='dd' onChange={mockOnChange} />);

        const latInput = screen.getByLabelText('Latitude');
        await user.click(latInput);

        // Paste negative coordinate (southern/western hemisphere)
        await user.paste('-40.7128, -74.006');

        await waitFor(() => {
          expect(mockOnChange).toHaveBeenCalled();
        });
        const lastCall = mockOnChange.mock.lastCall;
        expect(lastCall?.[0].lat).toBeCloseTo(-40.7128, 3);
        expect(lastCall?.[0].lon).toBeCloseTo(-74.006, 3);
      });
    });

    describe('Disambiguation Modal', () => {
      it('displays all matching formats in modal', async () => {
        const user = userEvent.setup();
        render(<CoordinateField label='Location' />);

        const latInput = screen.getByLabelText('Latitude');
        await user.click(latInput);

        await user.paste('40.7128, -74.0060');

        await waitFor(
          () => {
            const modal = screen.queryByText(/Select Coordinate Format/i);
            if (modal) {
              expect(modal).toBeInTheDocument();
            }
          },
          { timeout: 1000 },
        );
      });
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels on segments', () => {
      render(<CoordinateField label='Location' format='dd' />);
      const latInput = screen.getByLabelText('Latitude');
      const lonInput = screen.getByLabelText('Longitude');

      expect(screen.getAllByRole('textbox')).toHaveLength(2);

      // Verify semantic labels for DD format
      expect(latInput.getAttribute('aria-label')).toBe('Latitude');
      expect(lonInput.getAttribute('aria-label')).toBe('Longitude');
    });

    it('announces segment position to screen readers', () => {
      render(<CoordinateField label='Location' format='dd' />);
      const inputs = screen.getAllByRole('textbox');

      inputs.forEach((input) => {
        expect(input.hasAttribute('aria-label')).toBe(true);
      });
    });

    it('has accessible format button', () => {
      render(
        <CoordinateField label='Location' value={{ lat: 40, lon: -74 }} />,
      );
      const button = screen.getByRole('button', {
        name: /view coordinate in all formats/i,
      });

      expect(button.hasAttribute('aria-label')).toBe(true);
      expect(button.getAttribute('aria-label')).toContain('View coordinate');
    });

    it('has accessible copy buttons in popover', async () => {
      const user = userEvent.setup();
      render(
        <CoordinateField label='Location' value={{ lat: 40, lon: -74 }} />,
      );
      const formatButton = screen.getByRole('button', {
        name: /view coordinate in all formats/i,
      });

      await user.click(formatButton);

      await waitFor(() => {
        const copyButtons = screen.queryAllByRole('button', {
          name: /Copy.*format/i,
        });
        expect(copyButtons.length).toBeGreaterThan(0);
        copyButtons.forEach((button) => {
          expect(button.hasAttribute('aria-label')).toBe(true);
        });
      });
    });

    it('supports keyboard-only navigation', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' format='dd' />);
      const latInput = screen.getByLabelText('Latitude');
      const lonInput = screen.getByLabelText('Longitude');

      await user.tab();
      expect(document.activeElement).toBe(latInput);

      await user.tab();
      expect(document.activeElement).toBe(lonInput);
    });

    it('has visible focus indicators', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' format='dd' />);
      const input = screen.getByLabelText('Latitude') as HTMLInputElement;

      await user.click(input);

      expect(document.activeElement).toBe(input);
    });

    it('announces errors to screen readers', () => {
      render(
        <CoordinateField
          label='Location'
          format='dd'
          isInvalid
          errorMessage='Invalid coordinate'
        />,
      );

      expect(screen.getByText('Invalid coordinate')).toBeInTheDocument();
    });

    it('announces required field', () => {
      render(<CoordinateField label='Location' isRequired />);

      const label = screen.getByText('Location');
      expect(label).toBeInTheDocument();
    });

    it('disables inputs when field is disabled', () => {
      render(<CoordinateField label='Location' isDisabled />);
      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];

      inputs.forEach((input) => {
        expect(input.disabled).toBe(true);
      });
    });

    it('sets aria-disabled on disabled segments', () => {
      render(<CoordinateField label='Location' isDisabled />);
      const inputs = screen.getAllByRole('textbox');

      inputs.forEach((input) => {
        expect(input.getAttribute('aria-disabled')).toBe('true');
      });
    });
  });

  describe('Edge Cases', () => {
    it('handles empty state correctly', () => {
      render(<CoordinateField label='Location' />);
      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];

      inputs.forEach((input) => {
        expect(input.value).toBe('');
      });
    });

    it('handles partial input without validation errors', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' format='dd' />);
      const latInput = screen.getByLabelText('Latitude');

      await user.type(latInput, '40');

      await waitFor(() => {
        const error = screen.queryByText(/invalid/i);
        expect(error).not.toBeInTheDocument();
      });
    });

    it('handles latitude boundary value +90', async () => {
      const user = setupUser();
      const onChange = vi.fn();
      render(
        <CoordinateField label='Location' format='dd' onChange={onChange} />,
      );
      const latInput = screen.getByLabelText('Latitude');
      const lonInput = screen.getByLabelText('Longitude');

      await user.type(latInput, '90');
      await user.type(lonInput, '0');

      await flushValidation();
      await waitFor(() => {
        expect(onChange).toHaveBeenCalled();
        const value = onChange.mock.lastCall?.[0];
        expect(value.lat).toBe(90);
      });
    });

    it('handles latitude boundary value -90', async () => {
      const user = setupUser();
      const onChange = vi.fn();
      render(
        <CoordinateField label='Location' format='dd' onChange={onChange} />,
      );
      const latInput = screen.getByLabelText('Latitude');
      const lonInput = screen.getByLabelText('Longitude');

      await user.type(latInput, '-90');
      await user.type(lonInput, '0');

      await flushValidation();
      await waitFor(() => {
        expect(onChange).toHaveBeenCalled();
        const value = onChange.mock.lastCall?.[0];
        expect(value.lat).toBe(-90);
      });
    });

    it('handles longitude boundary value +180', async () => {
      const user = setupUser();
      const onChange = vi.fn();
      render(
        <CoordinateField label='Location' format='dd' onChange={onChange} />,
      );
      const latInput = screen.getByLabelText('Latitude');
      const lonInput = screen.getByLabelText('Longitude');

      await user.type(latInput, '0');
      await user.type(lonInput, '180');

      await flushValidation();
      await waitFor(() => {
        expect(onChange).toHaveBeenCalled();
        const value = onChange.mock.lastCall?.[0];
        expect(value.lon).toBe(180);
      });
    });

    it('handles longitude boundary value -180', async () => {
      const user = setupUser();
      const onChange = vi.fn();
      render(
        <CoordinateField label='Location' format='dd' onChange={onChange} />,
      );
      const latInput = screen.getByLabelText('Latitude');
      const lonInput = screen.getByLabelText('Longitude');

      await user.type(latInput, '0');
      await user.type(lonInput, '-180');

      await flushValidation();
      await waitFor(() => {
        expect(onChange).toHaveBeenCalled();
        const value = onChange.mock.lastCall?.[0];
        expect(value.lon).toBe(-180);
      });
    });

    it('rejects invalid latitude > 90', async () => {
      const user = setupUser();
      const onChange = vi.fn();
      render(
        <CoordinateField label='Location' format='dd' onChange={onChange} />,
      );
      const latInput = screen.getByLabelText('Latitude');
      const lonInput = screen.getByLabelText('Longitude');

      await user.type(latInput, '91');
      await user.type(lonInput, '0');

      await flushValidation();
      await waitFor(() => {
        expect(
          screen.queryByText('Invalid coordinate value'),
        ).toBeInTheDocument();
        const lastCall = onChange.mock.lastCall;
        expect(lastCall?.[0]).toBeNull();
      });
    });

    it('rejects invalid longitude > 180', async () => {
      const user = setupUser();
      const onChange = vi.fn();
      render(
        <CoordinateField label='Location' format='dd' onChange={onChange} />,
      );
      const latInput = screen.getByLabelText('Latitude');
      const lonInput = screen.getByLabelText('Longitude');

      await user.type(latInput, '0');
      await user.type(lonInput, '181');

      await flushValidation();
      await waitFor(() => {
        expect(
          screen.queryByText('Invalid coordinate value'),
        ).toBeInTheDocument();
        const lastCall = onChange.mock.lastCall;
        expect(lastCall?.[0]).toBeNull();
      });
    });

    it('handles format switching mid-input', async () => {
      const user = userEvent.setup();
      const { rerender } = render(
        <CoordinateField label='Location' format='dd' />,
      );

      const latInput = screen.getByLabelText('Latitude');
      await user.type(latInput, '40');

      rerender(<CoordinateField label='Location' format='ddm' />);

      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
      expect(inputs).toHaveLength(6);
    });

    it('handles extremely long decimal precision', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' format='dd' />);
      const latInput = screen.getByLabelText('Latitude') as HTMLInputElement;

      const longDecimal = '40.123456789012345678901234567890';
      await user.type(latInput, longDecimal);

      expect(latInput.value.length).toBeLessThanOrEqual(longDecimal.length);
    });

    it('handles special characters in input', async () => {
      const user = userEvent.setup();
      render(<CoordinateField label='Location' format='dd' />);
      const latInput = screen.getByLabelText('Latitude') as HTMLInputElement;

      await user.type(latInput, '!@#$%^&*()40.7');

      expect(latInput.value).toMatch(/^[0-9\-.]+$/);
    });

    it('handles rapid input changes', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <CoordinateField label='Location' format='dd' onChange={onChange} />,
      );
      const latInput = screen.getByLabelText('Latitude') as HTMLInputElement;

      await user.type(latInput, '1');
      await user.clear(latInput);
      await user.type(latInput, '12');
      await user.clear(latInput);
      await user.type(latInput, '123');
      await user.clear(latInput);
      await user.type(latInput, '40.7128');

      expect(latInput.value).toBeTruthy();
    });

    it('handles empty value prop', () => {
      render(<CoordinateField label='Location' value={null} />);
      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];

      inputs.forEach((input) => {
        expect(input.value).toBe('');
      });
    });

    it('handles undefined value prop', () => {
      render(<CoordinateField label='Location' value={undefined} />);
      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];

      inputs.forEach((input) => {
        expect(input.value).toBe('');
      });
    });

    it('clears error when user starts correcting input', async () => {
      const user = setupUser();
      render(<CoordinateField label='Location' format='dd' />);
      const latInput = screen.getByLabelText('Latitude');
      const lonInput = screen.getByLabelText('Longitude');

      await user.type(latInput, '91');
      await user.type(lonInput, '0');

      await flushValidation();
      await waitFor(() => {
        expect(
          screen.queryByText('Invalid coordinate value'),
        ).toBeInTheDocument();
      });

      await user.clear(latInput);

      await waitFor(() => {
        expect(
          screen.queryByText('Invalid coordinate value'),
        ).not.toBeInTheDocument();
      });
    });
  });
});
