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
import { deckAccess } from './deck-access';
import type { MapViewState, Viewport } from '@deck.gl/core';

type FakeDeck = {
  isInitialized: boolean;
  getViewports(): readonly Viewport[];
  _getViewState(): MapViewState;
};

function createFakeDeck(): FakeDeck {
  const viewports = [{ id: 'main' }] as Viewport[];
  const viewState = { latitude: 20, longitude: 10, zoom: 5 } as MapViewState;

  return {
    isInitialized: true,
    getViewports: () => viewports,
    // biome-ignore lint/style/useNamingConvention: deck.gl private API name
    _getViewState: () => viewState,
  };
}

describe('deckAccess', () => {
  it('returns zero values while the deck has not been added', () => {
    // Arrange
    const instance = {};

    // Act
    const access = deckAccess(instance);

    // Assert
    expect(access.isInitialized).toBe(false);
    expect(access.getViewports()).toEqual([]);
    expect(access.getViewState()).toBeUndefined();
  });

  it.each([undefined, null])(
    'returns zero values when the fiber store holds %s',
    (instance) => {
      // Act
      const access = deckAccess(instance);

      // Assert
      expect(access.isInitialized).toBe(false);
      expect(access.getViewports()).toEqual([]);
      expect(access.getViewState()).toBeUndefined();
    },
  );

  it('returns private deck values after the deck has been added', () => {
    // Arrange
    const deck = createFakeDeck();
    const instance = {
      // biome-ignore lint/style/useNamingConvention: deck.gl exposes the Deck instance as _deck
      _deck: deck,
    };

    // Act
    const access = deckAccess(instance);

    // Assert
    expect(access.isInitialized).toBe(true);
    expect(access.getViewports()).toBe(deck.getViewports());
    expect(access.getViewState()).toBe(deck._getViewState());
  });

  it('throws when an attached deck lacks a required private API', () => {
    // Arrange
    const instance = {
      // biome-ignore lint/style/useNamingConvention: deck.gl exposes the Deck instance as _deck
      _deck: { getViewports: () => [] },
    };

    // Act and assert
    expect(() => deckAccess(instance)).toThrow('_deck._getViewState');
  });
});
