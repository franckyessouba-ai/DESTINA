import React from 'react';

interface OceanBackdropProps {
  imageSrc?: string;
  imageAlt?: string;
  intensity?: 'subtle' | 'hero';
}

const STARS = [
  { top: '6%', left: '8%', size: 2.2, delay: '0s', gold: false },
  { top: '9%', left: '19%', size: 1.6, delay: '1.2s', gold: false },
  { top: '13%', left: '31%', size: 2.4, delay: '0.5s', gold: true },
  { top: '7%', left: '43%', size: 1.8, delay: '2.1s', gold: false },
  { top: '11%', left: '56%', size: 2.6, delay: '0.7s', gold: false },
  { top: '5%', left: '68%', size: 1.6, delay: '1.9s', gold: false },
  { top: '15%', left: '79%', size: 2.3, delay: '1.4s', gold: true },
  { top: '8%', left: '90%', size: 2.1, delay: '2.5s', gold: false },
  { top: '20%', left: '14%', size: 1.8, delay: '0.9s', gold: false },
  { top: '23%', left: '26%', size: 1.5, delay: '2.8s', gold: false },
  { top: '19%', left: '39%', size: 2.0, delay: '1.6s', gold: false },
  { top: '25%', left: '49%', size: 2.3, delay: '0.3s', gold: true },
  { top: '21%', left: '63%', size: 1.7, delay: '2.2s', gold: false },
  { top: '27%', left: '74%', size: 1.8, delay: '1.1s', gold: false },
  { top: '18%', left: '86%', size: 2.0, delay: '2.9s', gold: false },
  { top: '29%', left: '94%', size: 1.6, delay: '0.4s', gold: false },
  { top: '33%', left: '11%', size: 2.2, delay: '2.6s', gold: false },
  { top: '37%', left: '22%', size: 1.6, delay: '1.7s', gold: false },
  { top: '35%', left: '35%', size: 1.8, delay: '3.1s', gold: false },
  { top: '39%', left: '60%', size: 1.7, delay: '0.8s', gold: false },
  { top: '34%', left: '82%', size: 2.1, delay: '1.3s', gold: true },
  { top: '42%', left: '91%', size: 1.5, delay: '2.3s', gold: false },
  { top: '46%', left: '17%', size: 1.5, delay: '1.9s', gold: false },
  { top: '44%', left: '71%', size: 1.6, delay: '0.6s', gold: false },
];

export const OceanBackdrop: React.FC<OceanBackdropProps> = ({
  imageSrc,
  imageAlt = 'Océan nocturne sous les étoiles',
  intensity = 'subtle',
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0A1633]" aria-hidden="true">
      {imageSrc && (
        <img
          src={imageSrc}
          alt={imageAlt}
          referrerPolicy="no-referrer"
          className={`absolute inset-0 h-full w-full object-cover ${
            intensity === 'hero' ? 'opacity-65' : 'opacity-26'
          }`}
        />
      )}

      {/* Measured contrast gradient scrim */}
      <div
        className={`absolute inset-0 ${
          intensity === 'hero'
            ? 'bg-gradient-to-b from-[#0A1633]/55 via-[#0A1633]/48 to-[#0A1633]/92'
            : 'bg-gradient-to-b from-[#0A1633]/88 via-[#0A1633]/82 to-[#0E2042]/96'
        }`}
      />

      {/* Subtle golden moonlight halo */}
      <div
        className="absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full blur-3xl opacity-22"
        style={{ background: 'radial-gradient(circle, #D4AF37 0%, transparent 70%)' }}
      />

      {/* Gentle twinkling stars */}
      {STARS.map((star, idx) => (
        <span
          key={idx}
          className={`absolute rounded-full animate-destina-twinkle ${
            star.gold ? 'bg-[#F0D77B]' : 'bg-white'
          }`}
          style={{
            top: star.top,
            left: star.left,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDelay: star.delay,
            boxShadow: star.gold
              ? '0 0 8px rgba(212, 175, 55, 0.7)'
              : '0 0 6px rgba(255, 255, 255, 0.65)',
          }}
        />
      ))}

      {/* Subtle animated wave layers near bottom horizon */}
      <svg
        className="absolute bottom-0 left-[-10%] w-[120%] h-36 opacity-25 animate-destina-wave-slow"
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
      >
        <path
          fill="#142B50"
          d="M0,64 C240,128 480,0 720,64 C960,128 1200,16 1440,64 L1440,160 L0,160 Z"
        />
      </svg>
      <svg
        className="absolute bottom-0 left-[-10%] w-[120%] h-24 opacity-30 animate-destina-wave"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
      >
        <path
          fill="#1B3866"
          d="M0,48 C320,104 640,8 960,64 C1160,96 1320,40 1440,56 L1440,120 L0,120 Z"
        />
      </svg>
    </div>
  );
};
