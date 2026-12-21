'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import type { PublicSettings } from '@/types/domain';
import { Header } from './Header';
import { Footer } from './Footer';
import { BackToTopButton } from './BackToTopButton';
import { AnalyticsTracker } from './AnalyticsTracker';
import { PageIntroLoader } from '@/components/motion/PageIntroLoader';
import { ScrollProgressBar } from '@/components/motion/ScrollProgressBar';
import { PageTransitionWrapper } from '@/components/motion/PageTransitionWrapper';

export function PublicShell({ children, settings }: { children: React.ReactNode; settings?: PublicSettings | null }) {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith('/admin');

  if (isAdminRoute) {
    return <>{children}</>;
  }

  return (
    <>
      <PageIntroLoader />
      <ScrollProgressBar />
      <AnalyticsTracker />
      <Header settings={settings} />
      <main id="main-content">
        <PageTransitionWrapper>{children}</PageTransitionWrapper>
      </main>
      <Footer settings={settings} />
      <BackToTopButton />
    </>
  );
}
