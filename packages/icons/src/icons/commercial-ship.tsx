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
const SvgCommercialShip = ({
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
      d='M15.509 22.875H8.512v-1.996h6.997zM10.108 14.91v2.207H8.512V14.91zM12.809 14.91v2.207h-1.596V14.91zM15.51 14.91v2.207h-1.596V14.91zM10.108 11.596v2.208H8.512v-2.208zM12.809 11.596v2.208h-1.596v-2.208zM15.51 11.596v2.208h-1.596v-2.208zM10.108 8.283v2.208H8.512V8.283zM12.809 8.283v2.208h-1.596V8.283zM15.51 8.283v2.208h-1.596V8.283z'
    />
    <path
      fill='currentColor'
      fillRule='evenodd'
      d='M12 1.125c.648 0 1.316.344 1.915.806.619.461 1.228 1.08 1.768 1.727a13.4 13.4 0 0 1 1.355 1.975c.166.314.314.608.413.883l.042.12c.098.265.114.42.114.656v14.122c0 .03-.02.059-.02.088-.01.03-.01.06-.02.079-.009.02-.028.04-.038.06a.3.3 0 0 1-.049.068c-.02.02-.04.029-.06.039q-.043.032-.087.049h-.01q-.353.12-.709.223v-2.246H7.408v2.251q-.367-.103-.73-.228h-.01c-.03-.01-.05-.03-.08-.05q-.028-.011-.058-.038c-.02-.02-.03-.05-.049-.069-.02-.03-.039-.05-.049-.069-.02-.03-.02-.049-.02-.078-.01-.03-.02-.06-.02-.089V7.282c0-.235.07-.51.168-.775q.147-.413.412-.884a12.7 12.7 0 0 1 1.355-1.974c.54-.648 1.15-1.267 1.768-1.729.599-.451 1.267-.795 1.905-.795M7.408 7.178v11.044h9.206V7.178z'
      clipRule='evenodd'
    />
  </svg>
);
export default SvgCommercialShip;
