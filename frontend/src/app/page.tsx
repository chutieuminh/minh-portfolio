import { pageLocale, pageMetadata, publicData, publicList } from '@/lib/api/server';
import type { Metadata } from 'next';
import type { ExperienceItem, Profile, Project, ServiceItem, SkillGroup } from '@/types/domain';
import { HomeClient } from '@/components/home/HomeClient';

const fallbackMetadata: Metadata = {
  title: 'Trần Ngọc Minh — Full-stack Web Developer',
  description:
    'Personal portfolio, selected full-stack case studies, technical stack, experience, and web services by Trần Ngọc Minh.',
  alternates: {
    canonical: '/',
  },
};

export async function generateMetadata({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return pageMetadata('/', fallbackMetadata, await pageLocale(searchParams));
}

export default async function HomePage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await pageLocale(searchParams);
  const [profile, skillGroups, projects, experiences, services] = await Promise.all([
    publicData<Profile>(`/profile?locale=${locale}`),
    publicList<SkillGroup>('/skills', locale),
    publicList<Project>('/projects', locale),
    publicList<ExperienceItem>('/experiences', locale),
    publicList<ServiceItem>('/services', locale),
  ]);

  const initialData =
    profile && skillGroups && projects && experiences && services
      ? { profile, skillGroups, projects, experiences, services }
      : undefined;

  return <HomeClient initialData={initialData} />;
}
