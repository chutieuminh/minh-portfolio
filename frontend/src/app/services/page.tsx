import { pageLocale, pageMetadata, publicList } from '@/lib/api/server';
import type { Metadata } from 'next';
import type { ServiceItem } from '@/types/domain';
import { ServicesClient } from '@/components/services/ServicesClient';

const fallbackMetadata: Metadata = {
  title: 'Services',
  description:
    'Website Design, Web Development, Website Deployment, and Website Maintenance services by Trần Ngọc Minh.',
  alternates: { canonical: '/services' },
};

export async function generateMetadata({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return pageMetadata('/services', fallbackMetadata, await pageLocale(searchParams));
}

export default async function ServicesPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await pageLocale(searchParams);
  const initialServices = (await publicList<ServiceItem>('/services', locale)) ?? undefined;
  return <ServicesClient initialServices={initialServices} />;
}
