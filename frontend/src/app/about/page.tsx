import { pageLocale, pageMetadata, publicData, publicList } from '@/lib/api/server';
import type { Metadata } from 'next';
import type { CertificationItem, EducationItem, Profile, SkillGroup } from '@/types/domain';
import { AboutClient } from '@/components/about/AboutClient';

const fallbackMetadata: Metadata = {
  title: 'About',
  description:
    'Background, engineering principles, technical capabilities, education, and certifications of Trần Ngọc Minh.',
  alternates: { canonical: '/about' },
};

export async function generateMetadata({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return pageMetadata('/about', fallbackMetadata, await pageLocale(searchParams));
}

export default async function AboutPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await pageLocale(searchParams);
  const [profile, skillGroups, education, certifications] = await Promise.all([
    publicData<Profile>(`/profile?locale=${locale}`),
    publicList<SkillGroup>('/skills', locale),
    publicList<EducationItem>('/education', locale),
    publicList<CertificationItem>('/certifications', locale),
  ]);

  const initialData =
    profile && skillGroups && education && certifications
      ? { profile, skillGroups, education, certifications }
      : undefined;

  return <AboutClient initialData={initialData} />;
}
