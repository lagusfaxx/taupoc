import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { countryBySlug } from '@/lib/international';
import { intlCountryLanding } from '@/lib/intl-landings';
import { IntlLandingPage, intlLandingMetadata } from '@/components/intl/LandingPage';

export const dynamic = 'force-dynamic';

type Params = Promise<{ pais: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const country = countryBySlug((await params).pais);
  return country ? intlLandingMetadata(intlCountryLanding(country)) : {};
}

export default async function Page({ params }: { params: Params }) {
  const country = countryBySlug((await params).pais);
  if (!country) notFound();
  return <IntlLandingPage landing={intlCountryLanding(country)} />;
}
