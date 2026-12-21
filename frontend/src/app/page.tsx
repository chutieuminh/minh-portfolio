import { pageLocale, pageMetadata } from '@/lib/api/server';
import type { Metadata } from 'next';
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

export default function HomePage() {
  return <HomeClient />;
}
