import type { Metadata } from 'next';
import { INTL_COUNTRIES_LANDING } from '@/lib/intl-landings';
import { IntlLandingPage, intlLandingMetadata } from '@/components/intl/LandingPage';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = intlLandingMetadata(INTL_COUNTRIES_LANDING);

export default function Page() {
  return <IntlLandingPage landing={INTL_COUNTRIES_LANDING} />;
}
