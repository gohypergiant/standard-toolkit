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

interface SVGRProps {
  title?: string;
  titleId?: string;
}
const SvgLocationStroke = ({
  title,
  titleId,
  ...props
}: SVGProps<SVGSVGElement> & SVGRProps): JSX.Element => (
  <svg
    xmlns='http://www.w3.org/2000/svg'
    fill='none'
    viewBox='0 0 24 24'
    aria-labelledby={titleId}
    {...props}
  >
    {title ? <title id={titleId}>{title}</title> : null}
    <path
      fill='currentColor'
      fillRule='evenodd'
      d='M12 19s6.5-5.41 6.5-9a6.5 6.5 0 1 0-13 0c0 3.59 6.5 9 6.5 9m0 2s8-6.582 8-11a8 8 0 1 0-16 0c0 4.418 8 11 8 11'
      clipRule='evenodd'
    />
    <path fill='currentColor' d='M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0' />
  </svg>
);
export default SvgLocationStroke;
