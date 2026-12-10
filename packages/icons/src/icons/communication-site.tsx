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
const SvgCommunicationSite = ({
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
      d='M4.9 16.2q-1.424-1.5-2.163-3.325A10 10 0 0 1 2 9.1q0-1.95.737-3.775A10.5 10.5 0 0 1 4.9 2l1.2 1.2Q4.9 4.4 4.3 5.963A8.7 8.7 0 0 0 3.7 9.1q0 1.575.6 3.138T6.1 15zm2.4-2.4a6.8 6.8 0 0 1-1.487-2.2A6.4 6.4 0 0 1 5.3 9.1q0-1.275.513-2.5A6.8 6.8 0 0 1 7.3 4.4l1.2 1.2q-.75.675-1.125 1.6A5 5 0 0 0 7 9.1q0 .9.375 1.825T8.5 12.6zM7 21.1l3.375-10.125a2.7 2.7 0 0 1-.637-.825A2.3 2.3 0 0 1 9.5 9.1q0-1.05.725-1.775T12 6.6t1.775.725T14.5 9.1q0 .575-.238 1.05-.237.476-.637.825L17 21.1h-2l-.65-2H9.675L9 21.1zm3.325-4h3.35L12 12.1zm6.375-3.3-1.2-1.2q.75-.675 1.125-1.6T17 9.1q0-.9-.375-1.825A5 5 0 0 0 15.5 5.6l1.2-1.2a6.3 6.3 0 0 1 1.45 2.2q.475 1.225.55 2.5 0 1.275-.512 2.5a6.8 6.8 0 0 1-1.488 2.2m2.4 2.4L17.9 15q1.2-1.2 1.8-2.762t.6-3.138-.6-3.137T17.9 3.2L19.1 2q1.425 1.5 2.162 3.325A10 10 0 0 1 22 9.1q0 1.95-.7 3.775T19.1 16.2'
    />
  </svg>
);
export default SvgCommunicationSite;
