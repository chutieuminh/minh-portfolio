import { pageLocale, pageMetadata } from '@/lib/api/server';
import type { Metadata } from 'next';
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

export default function AboutPage() {
  return <AboutClient />;
}
