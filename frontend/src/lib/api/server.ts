import type { Metadata } from 'next';
import type { ApiResponse } from '@/types/api';
import type { Locale, SeoEntry } from '@/types/domain';
import { SITE_URL, USE_MOCK_API } from './config';

export async function publicApi(path: string, redirect: RequestRedirect = 'follow') {
  const base = process.env.INTERNAL_API_BASE_URL ??
    (process.env.NODE_ENV === 'development' ? 'http://localhost:4000/api/v1' : undefined);
  if (USE_MOCK_API || !base) return null;
  try {
    return await fetch(base.replace(/\/+$/, '') + path, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(1500),
      redirect,
    });
  } catch {
    return null;
  }
}
export async function publicData<T>(path: string): Promise<T | null> {
  const res = await publicApi(path);
  if (!res?.ok) return null;
  const envelope = await res.json().catch(() => null) as ApiResponse<T> | null;
  return envelope?.success ? envelope.data : null;
}
export async function publicList<T>(path: string, locale: Locale): Promise<T[] | null> {
  const sep = path.includes('?') ? '&' : '?';
  return publicData<T[]>(`${path}${sep}locale=${locale}&page=1&limit=100`);
}
export async function pageMetadata(route: string, fallback: Metadata, locale: Locale): Promise<Metadata> {
  const query = new URLSearchParams({ route, locale });
  const entry = await publicData<SeoEntry>('/seo?' + query);
  const url = locale === 'vi' ? route + '?lang=vi' : route;
  const canonical = entry?.canonicalUrl ?? url;
  const languages = { en: route, vi: route + '?lang=vi', 'x-default': route };
  if (!entry) return { ...fallback, alternates: { canonical, languages } };
  let ogImageUrl: URL | undefined;
  if (entry.ogImage) {
    try {
      ogImageUrl = new URL(entry.ogImage, SITE_URL);
    } catch {
      ogImageUrl = undefined;
    }
  }
  return {
    title: entry.metaTitle,
    description: entry.metaDescription,
    alternates: { canonical, languages },
    robots: { index: !entry.noIndex, follow: true },
    openGraph: {
      title: entry.metaTitle, description: entry.metaDescription,
      images: ogImageUrl ? [ogImageUrl] : undefined,
      url: canonical, locale: locale === 'vi' ? 'vi_VN' : 'en_US',
    },
  };
}
export async function pageLocale(searchParams: Promise<Record<string, string | string[] | undefined>>): Promise<Locale> {
  return (await searchParams).lang === 'vi' ? 'vi' : 'en';
}
