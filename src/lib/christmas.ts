import 'server-only';
import { getSettings } from './settings';

/**
 * Estética de Navidad: lo que la tienda muestra cuando está encendida en
 * Ajustes → Navidad. Devuelve null apagada, así cada pieza se omite sola.
 * Los descuentos no pasan por acá: se cargan en los productos.
 */
export interface ChristmasCampaign {
  barText: string;
  /** Días que quedan para comprar con entrega antes del 24. Null: no se dice. */
  daysLeft: number | null;
  /** Fecha límite escrita para el cliente, ej. "viernes 18 de diciembre". */
  shipByLabel: string | null;
  snow: boolean;
}

const TZ = 'America/Santiago';

/** Fecha de hoy en Chile como AAAA-MM-DD. */
function todayInChile(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

function daysBetween(from: string, to: string): number {
  const a = Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10));
  const b = Date.UTC(+to.slice(0, 4), +to.slice(5, 7) - 1, +to.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

export function shipByInfo(shipBy: string, now = new Date()): { daysLeft: number; label: string } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(shipBy)) return null;
  const daysLeft = daysBetween(todayInChile(now), shipBy);
  if (daysLeft < 0) return null;
  // Mediodía UTC: el día no se corre al formatear en hora de Chile.
  const label = new Intl.DateTimeFormat('es-CL', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' })
    .format(new Date(`${shipBy}T12:00:00Z`))
    .replace(',', '');
  return { daysLeft, label };
}

export async function getChristmas(): Promise<ChristmasCampaign | null> {
  const s = await getSettings();
  if (!s.christmasEnabled) return null;
  const ship = shipByInfo(s.christmasShipBy);
  return {
    barText: s.christmasBarText,
    daysLeft: ship?.daysLeft ?? null,
    shipByLabel: ship?.label ?? null,
    snow: s.christmasSnow,
  };
}
