import { StorePrefs } from '@/components/store/StorePrefs';
import { Analytics } from '@/components/shared/Analytics';
import { Header } from '@/components/store/Header';
import { Footer } from '@/components/store/Footer';
import { MetaPixel } from '@/components/store/MetaPixel';
import { getSettings } from '@/lib/settings';
import { WhatsAppButton } from '@/components/shared/WhatsAppButton';
import { RouletteWheel } from '@/components/shared/RouletteWheel';
import { rouletteSegments, rouletteVisible } from '@/lib/roulette';
import { getRoulette } from '@/lib/roulette-store';
import { getTopSizeDeal } from '@/lib/catalog';
import { DealPopup } from '@/components/store/DealPopup';
import { Snowfall } from '@/components/store/xmas/Snowfall';
import { getChristmas } from '@/lib/christmas';

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, roulette, christmas] = await Promise.all([getSettings(), getRoulette(), getChristmas()]);
  // En Navidad la rebaja es pareja: el popup mostraría una talla cualquiera
  // como si fuera una oferta aparte.
  const deal =
    settings.dealPopupEnabled && !christmas ? await getTopSizeDeal().catch(() => null) : null;
  return (
    <MetaPixel pixelId={settings.metaPixelId}>
      <StorePrefs
        value={{
          transferDiscount: settings.transferEnabled ? settings.transferDiscount : 0,
          // Sin número de WhatsApp no hay a dónde pedir la talla.
          backorderDays:
            settings.backorderEnabled && settings.whatsapp.replace(/\D/g, '') ? settings.backorderDays : 0,
        }}
      >
      <Analytics />
      <div className="flex min-h-screen flex-col">
        <Header />
        <main id="contenido" className="flex-1">
          {children}
        </main>
        <Footer />
      </div>
      </StorePrefs>
      <WhatsAppButton phone={settings.whatsapp} message="Hola, les escribo desde taupoc.cl." />
      {deal ? <DealPopup deal={deal} /> : null}
      {christmas?.snow ? <Snowfall /> : null}
      {rouletteVisible(roulette, 'CL') ? (
        <RouletteWheel
          segments={rouletteSegments(roulette, 'CL')}
          theme="dark"
          title={roulette.title}
          buttonLabel={roulette.buttonLabel}
          autoOpenSeconds={roulette.autoOpenSeconds}
          exitIntent={roulette.exitIntent}
          snoozeDays={roulette.snoozeDays}
        />
      ) : null}
    </MetaPixel>
  );
}
