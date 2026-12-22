import { pageLocale, pageMetadata, publicData, publicList } from '@/lib/api/server';
import type { Metadata } from 'next';
import type {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  Profile,
  Project,
  SkillGroup,
} from '@/types/domain';
import { ResumeClient } from '@/components/resume/ResumeClient';

const fallbackMetadata: Metadata = {
  title: 'Online CV',
  description:
    'Bilingual English and Vietnamese online CV and PDF download for Trần Ngọc Minh — Full-stack Web Developer.',
  alternates: { canonical: '/resume' },
};

export async function generateMetadata({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return pageMetadata('/resume', fallbackMetadata, await pageLocale(searchParams));
}

export default async function ResumePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await pageLocale(searchParams);
  const [profile, skillGroups, experiences, education, certifications, projects] =
    await Promise.all([
      publicData<Profile>(`/profile?locale=${locale}`),
      publicList<SkillGroup>('/skills', locale),
      publicList<ExperienceItem>('/experiences', locale),
      publicList<EducationItem>('/education', locale),
      publicList<CertificationItem>('/certifications', locale),
      publicList<Project>('/projects', locale),
    ]);

  const initialData =
    profile && skillGroups && experiences && education && certifications && projects
      ? { profile, skillGroups, experiences, education, certifications, projects }
      : undefined;

  return <ResumeClient initialData={initialData} />;
}
