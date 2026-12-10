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
const SvgAnchor = ({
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
      d='M8.88 21.45a10.9 10.9 0 0 1-2.9-1.5 8.7 8.7 0 0 1-2.14-2.22Q3 16.46 3 15v-3l4 3-1.55 1.55q.73 1.27 2.3 2.2 1.58.93 3.25 1.18V11H8V9h3V7.82a3.1 3.1 0 0 1-1.44-1.08A2.9 2.9 0 0 1 9 5q0-1.25.88-2.12A2.94 2.94 0 0 1 12 2q1.24-.01 2.13.88T15 5q0 .97-.56 1.74A2.96 2.96 0 0 1 13 7.82V9h3v2h-3v8.93q1.68-.25 3.25-1.18t2.3-2.2L17 15l4-3v3q0 1.45-.84 2.73a8.5 8.5 0 0 1-2.14 2.22 11.3 11.3 0 0 1-2.9 1.5Q13.53 22 12 22t-3.12-.55M12 6a.95.95 0 0 0 .71-.29A.95.95 0 0 0 13 5a.95.95 0 0 0-.29-.71A1.02 1.02 0 0 0 12 4a.92.92 0 0 0-.71.29A.99.99 0 0 0 11 5q0 .41.29.71T12 6'
    />
  </svg>
);
export default SvgAnchor;
