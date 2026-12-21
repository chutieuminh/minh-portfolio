import { pageLocale, pageMetadata, publicData } from '@/lib/api/server';
import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import type { PublicSettings } from '@/types/domain';
import { ContactClient } from '@/components/contact/ContactClient';
import { LoadingSkeleton } from '@/components/ui/Primitives';

const fallbackMetadata: Metadata = {
  title: 'Contact',
  description:
    'Submit a project brief or direct inquiry to Trần Ngọc Minh — Full-stack Web Developer.',
  alternates: { canonical: '/contact' },
};

export async function generateMetadata({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return pageMetadata('/contact', fallbackMetadata, await pageLocale(searchParams));
}

export default async function ContactPage() {
  const settings = await publicData<PublicSettings>('/settings');

  return (
    <Suspense
      fallback={
        <div className="container-editorial section-padding">
          <LoadingSkeleton rows={4} />
        </div>
      }
    >
      <ContactClient
        contactEmail={settings?.contactEmail}
        domain={settings?.domain}
      />
    </Suspense>
  );
}
