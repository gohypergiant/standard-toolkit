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

import { Button, ToggleButtonGroup } from '@accelint/design-toolkit';
import { useState } from 'react';
import { useStressTest } from '~/memlab/hooks/use-stress-test';
import { PROP_COMBOS } from './variants';

/**
 * MemLab Test Page: ToggleButtonGroup Component
 *
 * This page provides test scenarios for memory leak detection in the ToggleButtonGroup component.
 * It supports three testing modes:
 * 1. Mount/Unmount - Single show/hide cycle
 * 2. User Flow - Selecting options by pointer and keyboard in single and multiple selection groups
 * 3. Stress Test - Rapid mount/unmount cycles
 */
export function ToggleButtonGroupExample() {
  const [selectionChangeCount, setSelectionChangeCount] = useState(0);

  const {
    isRunning: isStressTesting,
    currentCycle: stressTestCount,
    totalCycles,
    run: runStressTest,
    visible: showGroups,
    toggle: toggleGroups,
  } = useStressTest({ cycles: 20, delay: 25 });

  return (
    <div
      data-testid='memlab-toggle-button-group-test'
      className='flex min-h-screen flex-col items-center gap-8 overflow-auto bg-surface-muted p-8'
    >
      <h1 className='text-xl font-bold'>ToggleButtonGroup Memory Leak Test</h1>

      {/* Test Controls */}
      <div className='flex gap-4'>
        <Button data-testid='toggle-groups' onPress={toggleGroups}>
          {showGroups ? 'Hide Groups' : 'Show Groups'}
        </Button>

        <Button
          data-testid='stress-test'
          onPress={runStressTest}
          isDisabled={isStressTesting}
        >
          {isStressTesting
            ? `Stress Testing (${stressTestCount}/${totalCycles})...`
            : `Stress Test (${totalCycles} cycles)`}
        </Button>
      </div>

      {/* Test Subject: ToggleButtonGroups */}
      {showGroups && (
        <div
          data-testid='toggle-button-group-container'
          className='flex w-full max-w-4xl flex-wrap items-start gap-8'
        >
          {PROP_COMBOS.map((props, k) => (
            <ToggleButtonGroup
              // biome-ignore lint/suspicious/noArrayIndexKey: PROP_COMBOS is a static list
              key={k}
              data-testid={`toggle-button-group-${k}`}
              {...props}
              onSelectionChange={() => setSelectionChangeCount((c) => c + 1)}
            />
          ))}
        </div>
      )}

      <p className='text-sm text-surface-inverse'>
        Selection changes: {selectionChangeCount} | Groups visible:{' '}
        {showGroups ? 'Yes' : 'No'}
      </p>
    </div>
  );
}
