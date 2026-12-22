'use client';

import React, { useRef } from 'react';
import { usePathname } from 'next/navigation';

export function PageTransitionWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const initialPathRef = useRef(pathname);
  const shouldAnimate = pathname !== initialPathRef.current;

  return (
    <div
      key={pathname}
      className={
        shouldAnimate
          ? 'page-enter min-h-[calc(100vh-var(--header-height))]'
          : 'min-h-[calc(100vh-var(--header-height))]'
      }
    >
      {children}
    </div>
  );
}
