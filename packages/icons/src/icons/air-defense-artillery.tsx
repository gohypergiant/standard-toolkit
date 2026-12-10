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
const SvgAirDefenseArtillery = ({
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
      d='m5.425 13.617 5.435-5.343a1 1 0 0 1 .77-.29l.958.049a.99.99 0 0 0 .77-.29l3.315-3.038c.394-.387-.05-.796.343-1.183L18.4 2.16a.566.566 0 0 1 .789 0l1.147 1.128a.543.543 0 0 1 0 .776l-1.385 1.361c-.394.387-.81-.05-1.204.338L14.435 8.8a.96.96 0 0 0-.296.756l.05.942a.95.95 0 0 1-.295.757l-5.436 5.344c-.833.82-2.198.82-3.033 0a2.09 2.09 0 0 1 0-2.982M3.5 20.845v-.8c0-.214.15-.395.365-.439l3.648-1.166v-.476c.575-.162 1.083-.42 1.494-.825l3.339-3.282 2.101 1.14c.39.22.612.599.612 1.04v2.443l4.128 1.126a.45.45 0 0 1 .365.439v.8h-5.58a2.802 2.802 0 0 0-2.686-3.625 2.8 2.8 0 0 0-2.687 3.625zm7.787-2.889c1.135 0 2.057.905 2.057 2.022S12.424 22 11.287 22c-1.135 0-2.057-.905-2.057-2.022s.92-2.022 2.057-2.022'
      clipRule='evenodd'
    />
  </svg>
);
export default SvgAirDefenseArtillery;
