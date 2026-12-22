import { pageLocale, pageMetadata, publicList } from '@/lib/api/server';
import type { Metadata } from 'next';
import type { CertificationItem, EducationItem, ExperienceItem } from '@/types/domain';
import { ExperienceClient } from '@/components/experience/ExperienceClient';

const fallbackMetadata: Metadata = {
  title: 'Experience',
  description:
    'Chronological engineering experience, education, and certifications of Trần Ngọc Minh.',
  alternates: { canonical: '/experience' },
};

export async function generateMetadata({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return pageMetadata('/experience', fallbackMetadata, await pageLocale(searchParams));
}

export default async function ExperiencePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await pageLocale(searchParams);
  const [experiences, education, certifications] = await Promise.all([
    publicList<ExperienceItem>('/experiences', locale),
    publicList<EducationItem>('/education', locale),
    publicList<CertificationItem>('/certifications', locale),
  ]);

  const initialData =
    experiences && education && certifications
      ? { experiences, education, certifications }
      : undefined;

  return <ExperienceClient initialData={initialData} />;
}
