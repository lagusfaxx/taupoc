'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const HIDDEN_ON = ['/checkout', '/carrito', '/cuenta'];
const FLAKES = 42;

interface Flake {
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
  blur: boolean;
}

/**
 * Nieve liviana sobre la tienda: copos de CSS puro, sin canvas ni librerías.
 * No recibe clics, no sale en el checkout y respeta "reducir movimiento".
 * Se arma recién en el navegador para que el HTML del servidor no dependa del azar.
 */
export function Snowfall() {
  const pathname = usePathname();
  const [flakes, setFlakes] = useState<Flake[]>([]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const n = window.innerWidth < 640 ? Math.round(FLAKES / 2) : FLAKES;
    setFlakes(
      Array.from({ length: n }, () => {
        const size = 2 + Math.random() * 4;
        return {
          left: Math.random() * 100,
          size,
          duration: 9 + Math.random() * 12,
          delay: -Math.random() * 20,
          drift: (Math.random() - 0.5) * 120,
          opacity: 0.35 + Math.random() * 0.5,
          blur: size > 4.5,
        };
      }),
    );
  }, []);

  if (flakes.length === 0) return null;
  if (HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="absolute top-0 block animate-snowfall rounded-full bg-white will-change-transform"
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.opacity,
              filter: f.blur ? 'blur(1px)' : undefined,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              '--drift': `${f.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
