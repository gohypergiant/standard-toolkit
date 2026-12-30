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

import { describe, expect, it } from 'vitest';
import Utm from './utm';

describe('utm', () => {
  describe('constructor', () => {
    it('should normalize lowercase hemisphere values', () => {
      // Arrange
      const upperCaseCoordinate = new Utm(31, 'S', 448251, 5411932);
      // @ts-expect-error testing lowercase runtime input normalization
      const lowerCaseCoordinate = new Utm(31, 's', 448251, 5411932);

      // Act
      const lowerCaseLatLon = lowerCaseCoordinate.toLatLon().toString();
      const upperCaseLatLon = upperCaseCoordinate.toLatLon().toString();

      // Assert
      expect(lowerCaseCoordinate.hemisphere).toBe('S');
      expect(lowerCaseCoordinate.toString()).toBe(
        upperCaseCoordinate.toString(),
      );
      expect(lowerCaseLatLon).toBe(upperCaseLatLon);
    });

    it('should reject hemisphere strings that are not exactly N or S', () => {
      // Arrange
      // @ts-expect-error testing an invalid runtime input
      const createUtm = () => new Utm(31, 'South', 448251, 5411932);

      // Act + Assert
      expect(createUtm).toThrow(RangeError);
      expect(createUtm).toThrow('invalid UTM hemisphere ‘South’');
    });
  });
});
