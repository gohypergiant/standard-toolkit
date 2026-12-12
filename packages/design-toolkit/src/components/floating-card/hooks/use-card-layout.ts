// __private-exports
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

import { useCallback, useState } from 'react';
import { BASE_Z_INDEX } from '../constants';
import type { UniqueId } from '@accelint/core/utility/uuid';
import type { Dimensions, FloatingCardLayout, Position } from '../types';

type CardLayouts = Record<UniqueId, FloatingCardLayout>;

type CardLayoutApi = {
  layouts: CardLayouts;
  registerCard: (
    id: UniqueId,
    title: string | undefined,
    position: Position,
    dimensions: Dimensions,
  ) => void;
  unregisterCard: (id: UniqueId) => void;
  moveCard: (id: UniqueId, position: Position) => void;
  resizeCard: (
    id: UniqueId,
    dimensions: Dimensions,
    position: Position,
  ) => void;
  bringToFront: (id: UniqueId) => void;
};

function getHighestZIndex(layouts: CardLayouts): number {
  return Object.values(layouts).reduce(
    (max, layout) => Math.max(max, layout.zIndex),
    BASE_Z_INDEX - 1,
  );
}

/**
 * Tracks position, size, and stacking order for the cards in one provider.
 *
 * @returns The layout registry and the operations that mutate it.
 *
 * @remarks
 * State is per-provider rather than module-level so two providers on a page
 * keep independent stacking orders.
 *
 * @example
 * ```tsx
 * // Inside FloatingCardProvider
 * const { layouts, registerCard, moveCard, bringToFront } = useCardLayout();
 *
 * registerCard(id, 'Details', { x: 20, y: 20 }, { width: 320, height: 240 });
 * moveCard(id, { x: 100, y: 80 });
 * bringToFront(id);
 * ```
 */
export function useCardLayout(): CardLayoutApi {
  const [layouts, setLayouts] = useState<CardLayouts>({});

  const registerCard = useCallback(
    (
      id: UniqueId,
      title: string | undefined,
      position: Position,
      dimensions: Dimensions,
    ) => {
      setLayouts((current) => {
        const existing = current[id];

        // An open card keeps the geometry it has, so a re-register cannot undo
        // a drag or resize. Only the title stays live.
        if (existing) {
          return existing.title === title
            ? current
            : { ...current, [id]: { ...existing, title } };
        }

        return {
          ...current,
          [id]: {
            title,
            position,
            dimensions,
            zIndex: getHighestZIndex(current) + 1,
          },
        };
      });
    },
    [],
  );

  const unregisterCard = useCallback((id: UniqueId) => {
    setLayouts((current) => {
      if (!current[id]) {
        return current;
      }

      const next = { ...current };
      delete next[id];

      return next;
    });
  }, []);

  const moveCard = useCallback((id: UniqueId, position: Position) => {
    setLayouts((current) =>
      current[id]
        ? { ...current, [id]: { ...current[id], position } }
        : current,
    );
  }, []);

  const resizeCard = useCallback(
    (id: UniqueId, dimensions: Dimensions, position: Position) => {
      setLayouts((current) =>
        current[id]
          ? { ...current, [id]: { ...current[id], dimensions, position } }
          : current,
      );
    },
    [],
  );

  const bringToFront = useCallback((id: UniqueId) => {
    setLayouts((current) => {
      const target = current[id];

      if (!target) {
        return current;
      }

      // Already on top -- skip the update so focusing a card repeatedly does
      // not re-render every sibling.
      if (target.zIndex === getHighestZIndex(current)) {
        return current;
      }

      // Renumber from the bottom rather than incrementing past the previous
      // top. Alternating focus between two cards would otherwise climb without
      // limit and eventually paint over application chrome.
      const ordered = (
        Object.entries(current) as [UniqueId, FloatingCardLayout][]
      )
        .filter(([cardId]) => cardId !== id)
        .sort(([, a], [, b]) => a.zIndex - b.zIndex);

      const next = { ...current };

      ordered.forEach(([cardId, layout], index) => {
        next[cardId] = { ...layout, zIndex: BASE_Z_INDEX + index };
      });

      next[id] = { ...target, zIndex: BASE_Z_INDEX + ordered.length };

      return next;
    });
  }, []);

  return {
    layouts,
    registerCard,
    unregisterCard,
    moveCard,
    resizeCard,
    bringToFront,
  };
}
