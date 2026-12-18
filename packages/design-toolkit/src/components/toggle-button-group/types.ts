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

import type React from 'react';
import type { RefAttributes } from 'react';
import type { ToggleButtonGroupProps as BaseToggleButtonGroupProps } from 'react-aria-components';

type Option = {
  value: string | number;
  label?: string;
  icon?: React.ReactNode;
  disabled?: boolean;
};

export type ToggleButtonGroupProps = BaseToggleButtonGroupProps &
  RefAttributes<HTMLDivElement> & {
    options: Option[];
    size?: 'xsmall' | 'small' | 'medium' | 'large';
    orientation?: 'horizontal' | 'vertical';
    selectionMode?: 'single' | 'multiple';
    onSelectionChange?: (selectedKeys: Set<string | number>) => void;
    isIconOnly?: boolean;
    classNames?: {
      container?: string;
      button?: string;
      icon?: string;
    };
  };
