'use client';

import React from 'react';
import { ThemeProvider } from '@/lib/theme/context';
import { I18nProvider } from '@/lib/i18n/context';
import type { PublicSettings } from '@/types/domain';
import { PublicShell } from '@/components/layout/PublicShell';

export function AppProviders({ children, settings }: { children: React.ReactNode; settings?: PublicSettings | null }) {
  return (
    <ThemeProvider>
      <I18nProvider initialLocale={settings?.defaultLocale}>
        <PublicShell settings={settings}>{children}</PublicShell>
      </I18nProvider>
    </ThemeProvider>
  );
}
