'use client';

import { useState } from 'react';
import { IconCheck, IconCopy } from '@/components/ui/Icons';

/** Código del cupón con botón para copiarlo: en el celular nadie lo tipea bien. */
export function CopyCoupon({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* sin portapapeles el código igual está a la vista */
    }
  }

  return (
    <div className="inline-flex items-stretch overflow-hidden rounded-[6px] border border-dashed border-xmas-gold/70 bg-ink/60 backdrop-blur">
      <span className="flex flex-col justify-center px-4 py-2.5">
        <span className="font-display text-[9.5px] font-semibold uppercase tracking-mega text-xmas-gold">
          Cupón · {label}
        </span>
        <span className="mt-0.5 font-mono text-[19px] font-semibold tracking-[0.12em] text-chalk">{code}</span>
      </span>
      <button
        type="button"
        onClick={copy}
        className="flex items-center gap-2 border-l border-dashed border-xmas-gold/70 bg-xmas-gold px-4 font-display text-[10.5px] font-bold uppercase tracking-widest text-ink transition hover:brightness-110"
        aria-live="polite"
      >
        {copied ? <IconCheck className="h-4 w-4" /> : <IconCopy className="h-4 w-4" />}
        {copied ? 'Copiado' : 'Copiar'}
      </button>
    </div>
  );
}
