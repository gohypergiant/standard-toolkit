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

import type { FocusableElement } from '@react-types/shared';
import type { ComponentPropsWithRef, ReactNode, RefAttributes } from 'react';
import type { FocusableProps } from 'react-aria/Focusable';
import type {
  TooltipProps as AriaTooltipProps,
  TooltipTriggerComponentProps,
} from 'react-aria-components/Tooltip';

/**
 * Props for the TooltipTrigger component.
 */
export type TooltipTriggerProps = Omit<
  ComponentPropsWithRef<'div'>,
  'className'
> &
  TooltipTriggerComponentProps;

/**
 * Props for the Tooltip component.
 */
export type TooltipProps = AriaTooltipProps & {
  /** Element to render the tooltip into. Defaults to `document.body`; the element must be mounted when the tooltip mounts. */
  parentRef?: React.RefObject<HTMLElement | null>;
};

export type TooltipFocusableProps = Omit<FocusableProps, 'children'> &
  RefAttributes<FocusableElement> & { children?: ReactNode };
