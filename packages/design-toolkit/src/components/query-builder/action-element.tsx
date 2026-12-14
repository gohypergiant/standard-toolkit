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
'use client';

import 'client-only';
import { type ReactElement, useMemo } from 'react';
import { Button } from '../button';
import type { ActionProps } from 'react-querybuilder';

/**
 * ActionElement - Base button component for rule and group actions
 *
 * Renders a text-labeled button with support for disabled state translations.
 *
 * @example
 * ```tsx
 * <ActionElement
 *   title="Add Rule"
 *   handleOnClick={() => console.log('clicked')}
 *   disabled={false}
 * />
 * ```
 *
 * @param props - ActionProps from react-querybuilder.
 * @returns The rendered ActionElement button.
 */
export function ActionElement({
  disabled,
  disabledTranslation,
  title: titleProp,
  handleOnClick,
}: ActionProps): ReactElement {
  const title = useMemo(
    () =>
      disabledTranslation?.title && disabled
        ? disabledTranslation.title
        : titleProp,
    [disabledTranslation?.title, disabled, titleProp],
  );

  return (
    <Button
      isDisabled={disabled && !disabledTranslation}
      onPress={() => handleOnClick()}
      size='small'
      variant='outline'
    >
      {title}
    </Button>
  );
}
