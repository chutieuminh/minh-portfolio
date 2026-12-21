import { pageLocale, pageMetadata } from '@/lib/api/server';
import type { Metadata } from 'next';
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

export default function ExperiencePage() {
  return <ExperienceClient />;
}
