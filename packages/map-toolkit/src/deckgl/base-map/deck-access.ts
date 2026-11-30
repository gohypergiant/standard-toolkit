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

// __private-exports

import type { MapViewState, Viewport } from '@deck.gl/core';

type DeckViewport = Viewport & {
  latitude: number;
  longitude: number;
  zoom: number;
};

type DeckWithPrivateAccess = {
  isInitialized?: unknown;
  getViewports(): readonly DeckViewport[];
  _getViewState(): MapViewState;
};

type DeckglInstance = {
  _deck?: unknown;
};

/**
 * Determines whether a deck instance exposes the private methods BaseMap needs
 * to preserve its existing viewport and view-state behavior.
 *
 * @param value - The potential deck instance from the fiber renderer.
 * @returns Whether the value supports the required private deck access.
 *
 * @remarks pure function
 */
function hasPrivateDeckAccess(value: unknown): value is DeckWithPrivateAccess {
  if (!value || typeof value !== 'object') {
    return false;
  }

  return (
    'getViewports' in value &&
    typeof value.getViewports === 'function' &&
    '_getViewState' in value &&
    typeof value._getViewState === 'function'
  );
}

/**
 * Provides the BaseMap-specific private deck access required by the fiber
 * renderer integration. Deck is absent before the overlay is added and after
 * it is removed, so those lifecycle phases return safe zero values.
 *
 * @param instance - The fiber renderer's deck wrapper instance, or `undefined`
 * before the overlay attaches and after fiber unmounts it.
 * @returns Deck initialization, viewport, and view-state accessors.
 * @throws {Error} When an attached deck does not expose the required private APIs.
 */
export function deckAccess(instance: unknown): {
  isInitialized: boolean;
  getViewports(): readonly DeckViewport[];
  getViewState(): MapViewState | undefined;
} {
  const { _deck } = (instance ?? {}) as DeckglInstance;

  if (!_deck) {
    return {
      isInitialized: false,
      getViewports: () => [],
      getViewState: () => undefined,
    };
  }

  if (!hasPrivateDeckAccess(_deck)) {
    throw new Error(
      'Deck private APIs "_deck.getViewports" and "_deck._getViewState" are unavailable.',
    );
  }

  return {
    isInitialized: _deck.isInitialized === true,
    getViewports: () => _deck.getViewports(),
    getViewState: () => _deck._getViewState(),
  };
}
