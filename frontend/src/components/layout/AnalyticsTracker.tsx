'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { apiClient } from '@/lib/api/client';
import { useI18n } from '@/lib/i18n/context';

export function AnalyticsTracker() {
  const pathname = usePathname();
  const { locale } = useI18n();

  const lastPath = useRef<string | undefined>(undefined);
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    if (!pathname || pathname === lastPath.current) return;
    lastPath.current = pathname;
    if (pathname.startsWith('/admin')) return;
    const params = new URLSearchParams(window.location.search);
    const source = params.get('utm_source')?.trim();
    const utmSource = source && /^[a-z0-9_.-]{1,80}$/i.test(source) ? source : undefined;
    const referrer = document.referrer.slice(0, 2048) || undefined;
    queue.current = queue.current.then(async () => {
      await apiClient.trackEvent({ eventType: 'page_view', route: pathname, locale, referrer, utmSource });
      if (/^\/projects\/[a-z0-9-]+$/.test(pathname)) {
        await apiClient.trackEvent({ eventType: 'project_view', route: pathname, locale });
      }
    });
  }, [pathname, locale]);

  return null;
}
