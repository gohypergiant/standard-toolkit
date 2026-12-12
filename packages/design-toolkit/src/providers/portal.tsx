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

import {
  type PropsWithChildren,
  type ReactElement,
  type RefObject,
  useEffect,
  useState,
} from 'react';
import { UNSAFE_PortalProvider } from 'react-aria/PortalProvider';
import { useIsSSR } from 'react-aria/SSRProvider';

/**
 * Provides a portal container for rendering overlays and modals
 *
 * @param props - Component props.
 * @param props.parentRef - Optional ref to parent element for portal attachment.
 * @param props.inject - Optional element to inject as portal container.
 * @param props.children - Content to render within the portal context.
 * @returns The portal provider wrapping children.
 *
 * @example
 * ```tsx
 * // Render popovers, tooltips, and dialogs inside a specific container
 * // instead of document.body (the default)
 * const containerRef = useRef<HTMLDivElement>(null);
 *
 * <div ref={containerRef}>
 *   <PortalProvider parentRef={containerRef}>
 *     <App />
 *   </PortalProvider>
 * </div>
 * ```
 */
export function PortalProvider({
  parentRef,
  inject,
  children,
}: PropsWithChildren<{
  parentRef?: RefObject<HTMLElement | null>;
  inject?: HTMLElement | null;
}>): ReactElement {
  const isSSR = useIsSSR();
  const [portal, setPortal] = useState(isSSR ? null : document.body);

  useEffect(() => {
    const node = parentRef?.current;
    // TODO: Ensure proper ssr hydration
    const port = isSSR ? null : inject;

    if (node && port) {
      node.appendChild(port);

      setPortal(port);
    } else if (node) {
      setPortal(node);
    }

    return () => {
      port?.remove();

      setPortal(isSSR ? null : document.body);
    };
  }, [isSSR, parentRef, inject]);

  return (
    <UNSAFE_PortalProvider getContainer={() => portal}>
      {children}
    </UNSAFE_PortalProvider>
  );
}
