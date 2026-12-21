import type { MetadataRoute } from 'next';
import { SITE_URL, USE_MOCK_API } from '@/lib/api/config';
import { publicData } from '@/lib/api/server';

export const dynamic = 'force-dynamic';

type Entry = { url: string; lastModified: string | null; languages?: Record<string, string> };

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await publicData<Entry[]>('/sitemap');
  if (entries) return entries.map(entry => ({
    url: entry.url, ...(entry.lastModified ? { lastModified: entry.lastModified } : {}),
    ...(entry.languages ? { alternates: { languages: entry.languages } } : {}),
  }));
  // Keep public navigation usable in mock development; production can recover on the next request.
  return USE_MOCK_API ? ['/', '/about', '/projects', '/experience', '/services', '/contact', '/resume']
    .map(route => ({ url: new URL(route, SITE_URL).href })) : [];
}
