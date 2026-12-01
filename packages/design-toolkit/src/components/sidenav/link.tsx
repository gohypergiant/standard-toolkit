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
'use client';
import 'client-only';
import { clsx } from '@accelint/design-foundation/lib/utils';
import ArrowNortheast from '@accelint/icons/arrow-northeast';
import { useRef } from 'react';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { Link } from 'react-aria-components/Link';
import { Provider } from 'react-aria-components/slots';
import { TextContext } from 'react-aria-components/Text';
import { Icon } from '../icon';
import { Tooltip } from '../tooltip';
import { TooltipTrigger } from '../tooltip/trigger';
import styles from './styles.module.css';
import type { SidenavLinkProps } from './types';

const ABSOLUTE_URL = /^(?:https?:)?\/\//i;

function isExternal(href?: string, target?: string) {
  if (target === '_blank') {
    return true;
  }

  if (!href) {
    return false;
  }

  // No readable origin (SSR): fall back to a syntactic check.
  if (typeof window === 'undefined') {
    return ABSOLUTE_URL.test(href);
  }

  try {
    return (
      new URL(href, window.location.href).origin !== window.location.origin
    );
  } catch {
    return ABSOLUTE_URL.test(href);
  }
}

/**
 * SidenavLink - Link component for sidenav
 *
 * Provides a link with tooltip for the sidenav
 *
 * @example
 * ```tsx
 * <SidenavLink href="https://example.com" textValue="External Link">
 *   <Icon><Link /></Icon>
 *   <Text>External Link</Text>
 * </SidenavLink>
 * ```
 *
 * @param props - {@link SidenavLinkProps}
 * @param props.children - Link content (icon and text).
 * @param props.classNames - Custom CSS class names for link elements.
 * @param props.textValue - Text displayed in the tooltip.
 * @param props.hideArrow - Hides the external-link arrow (default false: shown for external links only).
 * @returns The rendered SidenavLink component.
 */
export function SidenavLink({
  children,
  classNames,
  textValue,
  hideArrow = false,
  ...rest
}: SidenavLinkProps) {
  const showArrow = !hideArrow && isExternal(rest.href, rest.target);

  // Implement ref to place tooltip inside Link DOM to enable contextual styling
  const ref = useRef(null);

  return (
    <Provider
      values={[
        [TextContext, { className: clsx(styles.text, styles.transient) }],
      ]}
    >
      <TooltipTrigger>
        <Link
          {...rest}
          ref={ref}
          className={composeRenderProps(classNames?.button, (className) =>
            clsx('group/link', styles.link, className),
          )}
        >
          {composeRenderProps(children, (children) => (
            <>
              {children}
              {showArrow && (
                <Icon className={styles.transient}>
                  <ArrowNortheast />
                </Icon>
              )}
            </>
          ))}
        </Link>
        <Tooltip parentRef={ref} placement='right' className={styles.tooltip}>
          {textValue}
          {showArrow && (
            <Icon>
              <ArrowNortheast />
            </Icon>
          )}
        </Tooltip>
      </TooltipTrigger>
    </Provider>
  );
}
