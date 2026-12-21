import { pageLocale, pageMetadata } from '@/lib/api/server';
import type { Metadata } from 'next';
import { ProjectsClient } from '@/components/projects/ProjectsClient';

const fallbackMetadata: Metadata = {
  title: 'Projects',
  description:
    'Filterable archive of full-stack web projects and technical case studies by Trần Ngọc Minh.',
  alternates: { canonical: '/projects' },
};

export async function generateMetadata({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return pageMetadata('/projects', fallbackMetadata, await pageLocale(searchParams));
}

export default function ProjectsPage() {
  return <ProjectsClient />;
}
