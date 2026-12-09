import type { Metadata } from 'next';
import { INTL_LANDINGS } from '@/lib/intl-landings';
import { IntlLandingPage, intlLandingMetadata } from '@/components/intl/LandingPage';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = intlLandingMetadata(INTL_LANDINGS.homologados);

export default function Page() {
  return <IntlLandingPage landing={INTL_LANDINGS.homologados} />;
}
