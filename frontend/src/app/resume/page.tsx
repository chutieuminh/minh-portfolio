import { pageLocale, pageMetadata } from '@/lib/api/server';
import type { Metadata } from 'next';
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

export default function ResumePage() {
  return <ResumeClient />;
}
