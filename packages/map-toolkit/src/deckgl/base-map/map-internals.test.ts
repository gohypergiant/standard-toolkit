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

import { describe, expect, it, vi } from 'vitest';
import { addMapHandler } from './map-internals';
import type { Handler, Map as MapLibre } from 'maplibre-gl';

function createHandler(): Handler {
  return {} as Handler;
}

describe('addMapHandler', () => {
  it('throws when the private handler manager is unavailable', () => {
    // Arrange
    const map = {} as MapLibre;

    // Act and assert
    expect(() => addMapHandler(map, 'customRbz', createHandler())).toThrow(
      '_handlerManager._add',
    );
  });

  it('registers the handler through the private handler manager', () => {
    // Arrange
    const add = vi.fn<(name: string, handler: Handler) => void>();
    const manager = {};
    const map = {} as MapLibre;
    const handler = createHandler();
    Object.defineProperty(manager, '_add', { value: add });
    Object.defineProperty(map, '_handlerManager', { value: manager });

    // Act
    addMapHandler(map, 'customRbz', handler);

    // Assert
    expect(add).toHaveBeenCalledOnce();
    expect(add).toHaveBeenCalledWith('customRbz', handler);
  });
});
