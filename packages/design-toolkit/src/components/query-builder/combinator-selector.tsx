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
'use client';

import 'client-only';
import { Radio } from '../radio';
import { RadioGroup } from '../radio/group';
import { Tooltip } from '../tooltip';
import { TooltipTrigger } from '../tooltip/trigger';
import type { ReactElement } from 'react';
import type { CombinatorSelectorProps } from 'react-querybuilder';

const operatorDescriptions: Record<string, string> = {
  AND: 'All rules below must be true for a match',
  OR: 'One of the rules below must be true for a match',
};

/**
 * CombinatorSelector - AND/OR toggle for rule groups
 *
 * Renders a radio group with tooltips explaining each combinator's behavior.
 *
 * @param props - CombinatorSelectorProps from react-querybuilder.
 * @returns The rendered CombinatorSelector component.
 *
 * @example
 * ```tsx
 * // QueryBuilder uses this by default; pass it explicitly when composing
 * // your own controlElements map for react-querybuilder.
 * <QueryBuilder
 *   fields={fields}
 *   query={query}
 *   onQueryChange={setQuery}
 *   controlElements={{ combinatorSelector: CombinatorSelector }}
 * />
 * ```
 */
export function CombinatorSelector({
  options,
  value,
  handleOnChange,
}: CombinatorSelectorProps): ReactElement {
  return (
    <RadioGroup
      value={value}
      onChange={handleOnChange}
      orientation='horizontal'
      style={{ flexWrap: 'nowrap' }}
      label='Combinator'
      isRequired
    >
      {options.map((option) => (
        <Radio key={option.label} value={option.label}>
          <TooltipTrigger>
            <button type='button'>{option.label}</button>
            <Tooltip placement='top'>
              {operatorDescriptions[option.label]}
            </Tooltip>
          </TooltipTrigger>
        </Radio>
      ))}
    </RadioGroup>
  );
}
