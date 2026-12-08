import type { RefObject } from 'react';
import { useDemoV3Runtime, type DemoPhoneBridge } from '@/lib/v3/demo-runtime';

/**
 * A separate fiber owns booking queries/mutations. The generated visual page's
 * hook slots stay ref → page lifecycle regardless of runtime integrations.
 */
export function DemoRuntime({
  rootRef,
  phoneBridge,
}: {
  rootRef: RefObject<HTMLElement | null>;
  phoneBridge: RefObject<DemoPhoneBridge>;
}) {
  useDemoV3Runtime(rootRef, phoneBridge);
  return null;
}
