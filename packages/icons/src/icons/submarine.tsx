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

import type { JSX, SVGProps } from 'react';

interface SVGRProps {
  title?: string;
  titleId?: string;
}
const SvgSubmarine = ({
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
      d='M12 1.125c2.5 0 4.125 2.625 4.125 6.375L19.5 8.625v1.5h-3.375v1.125c0 3.375-1.125 6-2.25 7.875L16.5 20.25v1.5l-3.375-.375v1.5h-2.25v-1.5L7.5 21.75v-1.5l2.625-1.125c-1.125-1.875-2.25-4.5-2.25-7.875v-1.125H4.5v-1.5L7.875 7.5C7.875 3.75 9.5 1.125 12 1.125m0 4.125c-1.125 0-1.875.75-1.875 1.875v4.125l1.875 3 1.875-3V7.125C13.875 6 13.125 5.25 12 5.25'
      clipRule='evenodd'
    />
    <path
      fill='currentColor'
      d='M12 6.75a.75.75 0 0 1 .75.75v3.375L12 12l-.75-1.125V7.5a.75.75 0 0 1 .75-.75'
    />
  </svg>
);
export default SvgSubmarine;
