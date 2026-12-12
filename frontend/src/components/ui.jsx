import React from 'react';

export function SurfaceCard({ children, className = '', hover = false }) {
  return (
    <div
      className={`rounded-2xl border border-[#E8E8E8] bg-white shadow-card transition-all duration-200 ${
        hover ? 'hover:-translate-y-0.5 hover:border-[#D4D4D4] hover:shadow-editorial' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function PrimaryButton({
  children,
  className = '',
  type = 'button',
  disabled = false,
  onClick,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-xs font-semibold tracking-tight text-white transition-all duration-150 hover:bg-[#2A2A2A] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className = '',
  type = 'button',
  disabled = false,
  onClick,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-full border border-[#E8E8E8] bg-white px-5 py-2.5 text-xs font-semibold tracking-tight text-[#171717] transition-all duration-150 hover:border-[#CFCFCF] hover:bg-[#F8F8F6] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function StatusPill({ tone = 'neutral', children, className = '' }) {
  const tones = {
    neutral: 'border-[#E8E8E8] bg-[#F7F7F5] text-[#525252]',
    confirmed: 'border-emerald-200 bg-emerald-50/80 text-emerald-800',
    unclear: 'border-amber-200 bg-amber-50/80 text-amber-800',
    missing: 'border-rose-200 bg-rose-50/80 text-rose-800',
    conflict: 'border-neutral-300 bg-neutral-100 text-[#171717]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
        tones[tone] || tones.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function EditorialEmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#DCDCDC] bg-white p-10 text-center">
      {Icon && (
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#E8E8E8] bg-[#F7F7F5] text-[#525252]">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="mt-4 font-display text-base font-semibold text-[#171717]">{title}</h3>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#777777]">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
