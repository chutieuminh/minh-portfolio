import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { CaseStudyClient } from '@/components/projects/CaseStudyClient';
import { pageLocale, pageMetadata, publicApi } from '@/lib/api/server';

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const locale = await pageLocale(searchParams);
  return pageMetadata('/projects/' + slug, { title: 'Case Study: ' + slug }, locale);
}

export default async function ProjectCaseStudyPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const locale = await pageLocale(searchParams);
  const result = await publicApi('/projects/' + encodeURIComponent(slug) + '?locale=' + locale, 'manual');
  if (result?.status === 404) notFound();
  if (result?.status === 308) {
    const match = result.headers.get('Location')?.match(/^\/api\/v1\/projects\/([a-z0-9-]+)(?:\?|$)/);
    if (match?.[1]) permanentRedirect('/projects/' + match[1] + (locale === 'vi' ? '?lang=vi' : ''));
  }
  return <CaseStudyClient slug={slug} />;
}
