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

import { connection } from 'next/server';
import { Suspense } from 'react';
import { RbzClient } from './rbz-client';
import type { RbzControlMode, RbzOptionMode } from './rbz-client';

type PageProps = {
  searchParams: Promise<{ controls?: string; option?: string }>;
};

const RBZ_OPTION_MODES: readonly RbzOptionMode[] = [
  'center-origin',
  'constrained-aspect-ratio',
  'buffer',
  'default-style',
  'custom-style',
  'blocked-activation',
];
const RBZ_CONTROL_MODES: readonly RbzControlMode[] = [
  'measurement',
  'native',
  'cleanup',
];

function isRbzOptionMode(value: string | undefined): value is RbzOptionMode {
  return RBZ_OPTION_MODES.some((mode) => mode === value);
}

function isRbzControlMode(value: string | undefined): value is RbzControlMode {
  return RBZ_CONTROL_MODES.some((mode) => mode === value);
}

async function RbzRoute({ searchParams }: PageProps) {
  await connection();
  const { controls, option } = await searchParams;

  return (
    <RbzClient
      controlMode={isRbzControlMode(controls) ? controls : undefined}
      optionMode={isRbzOptionMode(option) ? option : 'default'}
    />
  );
}

/**
 * Renders the RBZ browser-test route with a server-selected option seam.
 *
 * @param props - Route search parameters that select one RBZ option configuration.
 * @returns The RBZ route.
 */
export default function Page(props: PageProps) {
  return (
    <Suspense fallback={null}>
      <RbzRoute {...props} />
    </Suspense>
  );
}
