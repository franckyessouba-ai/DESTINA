import React from 'react';

interface DestinaWaitAnimationProps {
  variant?: 'typing' | 'working' | 'inline';
  label?: string;
  tone?: 'gold' | 'dark';
  className?: string;
}

export const DestinaWaitAnimation: React.FC<DestinaWaitAnimationProps> = ({
  variant = 'working',
  label,
  tone = 'gold',
  className = '',
}) => {
  const dotBg = tone === 'dark' ? 'bg-[#0A1633]' : 'bg-[#D4AF37]';
  const dotBgMid = tone === 'dark' ? 'bg-[#0A1633]/85' : 'bg-[#E5CA70]';

  if (variant === 'inline') {
    return (
      <span
        className={`inline-flex items-center gap-1 ${className}`}
        aria-label={label || 'En cours…'}
        role="status"
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${dotBg} animate-destina-dot`}
          style={{ animationDelay: '0ms' }}
        />
        <span
          className={`h-1.5 w-1.5 rounded-full ${dotBgMid} animate-destina-dot`}
          style={{ animationDelay: '160ms' }}
        />
        <span
          className={`h-1.5 w-1.5 rounded-full ${dotBg} animate-destina-dot`}
          style={{ animationDelay: '320ms' }}
        />
      </span>
    );
  }

  if (variant === 'typing') {
    return (
      <div
        className={`inline-flex items-center gap-2.5 ${className}`}
        aria-live="polite"
        role="status"
      >
        <span className="inline-flex items-center gap-1.5 py-0.5">
          <span
            className="h-2 w-2 rounded-full bg-[#D4AF37] animate-destina-dot"
            style={{ animationDelay: '0ms' }}
          />
          <span
            className="h-2 w-2 rounded-full bg-[#E5CA70] animate-destina-dot"
            style={{ animationDelay: '160ms' }}
          />
          <span
            className="h-2 w-2 rounded-full bg-[#A9C5DC] animate-destina-dot"
            style={{ animationDelay: '320ms' }}
          />
        </span>
        {label && <span className="text-xs text-[#A9C5DC]/90">{label}</span>}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-center ${className}`}
      aria-live="polite"
      role="status"
    >
      <div className="inline-flex items-center gap-2 rounded-2xl border border-[#D4AF37]/25 bg-[#102244]/85 px-4 py-2.5 shadow-lg">
        <span
          className="h-2 w-2 rounded-full bg-[#D4AF37] animate-destina-dot"
          style={{ animationDelay: '0ms' }}
        />
        <span
          className="h-2.5 w-2.5 rounded-full bg-[#E5CA70] animate-destina-dot"
          style={{ animationDelay: '160ms' }}
        />
        <span
          className="h-2 w-2 rounded-full bg-[#A9C5DC] animate-destina-dot"
          style={{ animationDelay: '320ms' }}
        />
      </div>

      <div className="w-36 h-1 rounded-full bg-[#A9C5DC]/15 overflow-hidden">
        <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent animate-destina-bar-glide" />
      </div>

      {label && <p className="text-xs text-[#A9C5DC]/90">{label}</p>}
    </div>
  );
};
