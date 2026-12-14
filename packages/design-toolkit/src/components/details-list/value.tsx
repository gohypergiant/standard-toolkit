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
import { Text } from 'react-aria-components/Text';
import type { ReactElement } from 'react';
import type { DetailsListValueProps } from './types';

/**
 * DetailsListValue - Value component for DetailsList definition.
 *
 * Renders as a `<dd>` element within the DetailsList grid.
 * Supports complex React nodes as children for rich value content.
 *
 * @param props - The details list value props.
 * @returns The details list value component.
 *
 * @example
 * ```tsx
 * <DetailsList>
 *   <DetailsListLabel>Name</DetailsListLabel>
 *   <DetailsListValue>John Doe</DetailsListValue>
 * </DetailsList>
 * ```
 */
export function DetailsListValue(props: DetailsListValueProps): ReactElement {
  return <Text {...props} elementType='dd' slot='value' />;
}
