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
import { type ReactElement, useContext, useRef } from 'react';
import { useIsSSR } from 'react-aria/SSRProvider';
import { composeRenderProps } from 'react-aria-components/composeRenderProps';
import { Link } from 'react-aria-components/Link';
import { Provider } from 'react-aria-components/slots';
import { TextContext } from 'react-aria-components/Text';
import { Icon } from '../icon';
import { Tooltip } from '../tooltip';
import { TooltipTrigger } from '../tooltip/trigger';
import { SidenavContext } from './context';
import styles from './styles.module.css';
import type { SidenavLinkProps } from './types';

const ABSOLUTE_URL = /^(?:https?:)?\/\//i;

/**
 * Decides whether a link leaves the current site, which controls the arrow icon.
 *
 * @param href - The link destination.
 * @param target - The link target attribute.
 * @param isSSR - Whether this is the server render or the hydration render.
 * @returns `true` when `target` is `_blank` or `href` points at another origin.
 *
 * @remarks
 * During the server render and the hydration render, `window.location` cannot
 * be used: reading it would give the client a different answer than the
 * server and cause a hydration mismatch. In those renders, only absolute
 * `http(s)://` and protocol-relative `//` URLs count as external. After
 * hydration, the origin comparison takes over, so a same-origin absolute URL
 * loses the arrow and a URL with no origin (such as `mailto:`) gains it.
 */
function isExternal(
  href: string | undefined,
  target: string | undefined,
  isSSR: boolean,
): boolean {
  if (target === '_blank') {
    return true;
  }

  if (!href) {
    return false;
  }

  if (isSSR) {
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
 * Provides a link with a tooltip for the sidenav. The tooltip shows when the
 * sidenav is collapsed. An arrow icon marks external links: links with
 * `target="_blank"` or an `href` on another origin. Pass `aria-current="page"`
 * to highlight the link for the current page.
 *
 * @example
 * ```tsx
 * <SidenavLink href="/alerts" aria-current="page" textValue="Alerts">
 *   <Icon><Alert /></Icon>
 *   <Text>Alerts</Text>
 * </SidenavLink>
 *
 * <SidenavLink href="https://example.com" target="_blank" textValue="Help">
 *   <Icon><Help /></Icon>
 *   <Text>Help</Text>
 * </SidenavLink>
 * ```
 *
 * @param props - {@link SidenavLinkProps}
 * @param props.children - Link content (icon and text).
 * @param props.classNames - Custom CSS class names for link elements.
 * @param props.textValue - Text displayed in tooltip when collapsed.
 * @param props.hideArrow - Hides the arrow on an external link. Defaults to `false`.
 * @returns The rendered SidenavLink component.
 */
export function SidenavLink({
  children,
  classNames,
  textValue,
  hideArrow = false,
  ...rest
}: SidenavLinkProps): ReactElement {
  const { isOpen } = useContext(SidenavContext);
  const isSSR = useIsSSR();
  const showArrow = !hideArrow && isExternal(rest.href, rest.target, isSSR);

  // Implement ref to place tooltip inside Link DOM to enable contextual styling
  const ref = useRef(null);

  return (
    <Provider
      values={[
        [TextContext, { className: clsx(styles.text, styles.transient) }],
      ]}
    >
      <TooltipTrigger isDisabled={isOpen}>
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
