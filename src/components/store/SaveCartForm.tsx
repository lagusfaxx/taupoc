'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { saveCartEmail, type SaveCartState } from '@/actions/cart-email';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-11 shrink-0 border border-line bg-ink-700 px-4 font-display text-[11px] font-semibold uppercase tracking-widest text-chalk transition hover:border-[var(--accent)] disabled:opacity-50"
    >
      {pending ? 'Guardando…' : 'Guardar'}
    </button>
  );
}

/**
 * "¿Lo terminas después?" en el carrito. Es la captura para quien todavía
 * no llega al checkout: con el correo se le puede mandar el mismo carrito.
 */
export function SaveCartForm() {
  const [state, action] = useActionState<SaveCartState | null, FormData>(saveCartEmail, null);

  if (state?.ok) {
    return (
      <div className="border border-signal-ok/40 bg-signal-ok/10 px-4 py-3 text-[13px] text-signal-ok" role="status">
        {state.message}
      </div>
    );
  }

  return (
    <div className="border border-line bg-ink-900 p-4">
      <p className="font-display text-[12px] uppercase tracking-widest text-chalk">¿Lo terminas después?</p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-chalk-faint">
        Déjanos tu correo y te mandamos este carrito para retomarlo desde cualquier dispositivo.
      </p>
      <form action={action} className="mt-3 flex min-w-0 gap-2">
        {/* Trampa para bots: un humano no ve ni llena este campo. */}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        <label htmlFor="save-cart-email" className="sr-only">Correo electrónico</label>
        <input
          id="save-cart-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="tu@correo.cl"
          className="h-11 w-full min-w-0 flex-1 border border-line bg-ink-800 px-3 text-[14px] text-chalk placeholder:text-chalk-faint/70 focus:border-[var(--accent)] focus:outline-none"
        />
        <Submit />
      </form>
      {state && !state.ok ? <p className="mt-2 text-[12.5px] text-signal-bad" role="alert">{state.message}</p> : null}
      <p className="mt-2 text-[11.5px] text-chalk-faint/80">Máximo dos correos. Te puedes dar de baja con un clic.</p>
    </div>
  );
}
