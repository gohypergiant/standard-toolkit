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
const SvgTroops = ({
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
      d='M21.5 13.886c-.001.554-.454 1.004-1.014 1.005h-8.02c-.577.001-.862.5-1.27.874v3.51H8.254v-1.687a1 1 0 0 1-.13.008H3.5A1.01 1.01 0 0 1 2.5 16.59c0-.55.447-.998 1.002-1.005h4.621a.97.97 0 0 0 .66-.275c.998-.93 2.136-2.533 3.683-2.437l8.02.001c.561.004 1.014.455 1.014 1.011m-2.352-3.476a7.74 7.74 0 0 0-1.937-5.783 7.86 7.86 0 0 0-5.547-2.62A7.87 7.87 0 0 0 5.917 4.16a7.74 7.74 0 0 0-2.415 5.603v4.446h4.434c1.178-1.17 2.483-2.82 4.62-2.705v.007c.646-.03 6.721-.006 7.522-.013zM8.254 22h2.942v-1.35H8.254z'
    />
  </svg>
);
export default SvgTroops;
