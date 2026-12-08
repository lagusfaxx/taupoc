import type { SVGProps } from 'react';

/** Adornos dibujados en SVG: sin imágenes que cargar ni emojis que cambian por sistema. */

export function Snowflake(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" aria-hidden {...props}>
      <path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7" />
      <path d="M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3.8 10.3l3.4-.9-.9-3.4M20.2 13.7l-3.4.9.9 3.4M3.8 13.7l3.4.9-.9 3.4M20.2 10.3l-3.4-.9.9-3.4" />
    </svg>
  );
}

export function Gift(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" aria-hidden {...props}>
      <rect x="3.5" y="9" width="17" height="4" />
      <path d="M5 13v7.5h14V13M12 9v11.5" />
      <path d="M12 9c-1.2-3.4-5.5-4.3-5.5-1.6C6.5 9 12 9 12 9Zm0 0c1.2-3.4 5.5-4.3 5.5-1.6C17.5 9 12 9 12 9Z" />
    </svg>
  );
}

/** Esfera colgando de su hilo; `color` pinta la bola. */
export function Bauble({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 40 96" className={className} aria-hidden>
      <line x1="20" y1="0" x2="20" y2="50" stroke="rgba(233,196,106,.55)" strokeWidth="1" />
      <rect x="15" y="48" width="10" height="7" rx="1.5" fill="#E9C46A" />
      <circle cx="20" cy="73" r="18" fill={color} />
      <circle cx="20" cy="73" r="18" fill="url(#xmas-shine)" />
      <path d="M4 70c10 5 22 5 32 0" stroke="rgba(255,255,255,.35)" strokeWidth="1.5" fill="none" />
      <defs>
        <radialGradient id="xmas-shine" cx="0.35" cy="0.3" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity=".55" />
          <stop offset=".35" stopColor="#fff" stopOpacity=".08" />
          <stop offset="1" stopColor="#000" stopOpacity=".35" />
        </radialGradient>
      </defs>
    </svg>
  );
}

/** Estrella de cuatro puntas que titila. */
export function Sparkle({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden>
      <path d="M12 0c.8 6.2 5.8 11.2 12 12-6.2.8-11.2 5.8-12 12-.8-6.2-5.8-11.2-12-12C6.2 11.2 11.2 6.2 12 0Z" fill="currentColor" />
    </svg>
  );
}
