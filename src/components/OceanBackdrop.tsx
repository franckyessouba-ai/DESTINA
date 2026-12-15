import React from 'react';

interface OceanBackdropProps {
  imageSrc?: string;
  imageAlt?: string;
  intensity?: 'subtle' | 'hero';
}

const STARS = [
  { top: '8%', left: '12%', size: 2, delay: '0s' },
  { top: '14%', left: '34%', size: 1.5, delay: '1.1s' },
  { top: '11%', left: '58%', size: 2.5, delay: '0.6s' },
  { top: '20%', left: '78%', size: 1.8, delay: '1.8s' },
  { top: '6%', left: '88%', size: 2, delay: '2.4s' },
  { top: '26%', left: '22%', size: 1.5, delay: '0.4s' },
  { top: '29%', left: '47%', size: 2, delay: '1.5s' },
  { top: '24%', left: '66%', size: 1.5, delay: '2.1s' },
  { top: '17%', left: '92%', size: 1.5, delay: '0.9s' },
  { top: '34%', left: '10%', size: 2, delay: '2.7s' },
  { top: '32%', left: '84%', size: 1.5, delay: '1.3s' },
  { top: '12%', left: '72%', size: 1.8, delay: '3.1s' },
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
            intensity === 'hero' ? 'opacity-50' : 'opacity-22'
          }`}
        />
      )}

      {/* Measured contrast gradient scrim */}
      <div
        className={`absolute inset-0 ${
          intensity === 'hero'
            ? 'bg-gradient-to-b from-[#0A1633]/65 via-[#0A1633]/55 to-[#0A1633]/95'
            : 'bg-gradient-to-b from-[#0A1633]/90 via-[#0A1633]/85 to-[#0E2042]/96'
        }`}
      />

      {/* Subtle golden moonlight halo */}
      <div
        className="absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full blur-3xl opacity-20"
        style={{ background: 'radial-gradient(circle, #D4AF37 0%, transparent 70%)' }}
      />

      {/* Gentle twinkling stars */}
      {STARS.map((star, idx) => (
        <span
          key={idx}
          className="absolute rounded-full bg-white animate-destina-twinkle"
          style={{
            top: star.top,
            left: star.left,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDelay: star.delay,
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
