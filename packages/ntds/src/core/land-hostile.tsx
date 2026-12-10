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

/**
 * THIS IS A GENERATED FILE. DO NOT ALTER DIRECTLY.
 */

import type { SVGProps } from 'react';
import type { JSX } from 'react/jsx-runtime';

interface Props {
  title?: string;
  titleId?: string;
}
export const SvgLandHostile = ({
  title,
  titleId,
  ...props
}: SVGProps<SVGSVGElement> & Props): JSX.Element => {
  const { fill } = props;
  const fillColor = fill ?? '#FF69B4';
  const hasTitle = typeof title === 'string' && Boolean(title.trim());

  return (
    <svg
      width='24'
      height='24'
      viewBox='0 0 24 24'
      fill='none'
      xmlns='http://www.w3.org/2000/svg'
      aria-labelledby={hasTitle ? titleId : undefined}
      {...props}
    >
      {hasTitle && <title id={titleId}>{title}</title>}
      <path d='M13 23H11V19H12H13V23Z' fill={fillColor} />
      <path d='M14 12L12 14L10 12L12 10L14 12Z' fill={fillColor} />
      <path
        fillRule='evenodd'
        clipRule='evenodd'
        d='M18 12L12 18L6 12L12 6L18 12ZM8 12L12 16L16 12L12 8L8 12Z'
        fill={fillColor}
      />
      <path d='M23 11V13H19V12V11H23Z' fill={fillColor} />
      <path d='M5 12V13H1V11H5V12Z' fill={fillColor} />
      <path d='M13 5H12H11V1H13V5Z' fill={fillColor} />
      <path d='M12 10L14 12L12 14L10 12L12 10Z' fill={fillColor} />
    </svg>
  );
};
