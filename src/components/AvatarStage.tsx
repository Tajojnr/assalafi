import { useState } from 'react';
import type { AvatarState } from '../types';

const FALLBACK_IMAGE = '/assets/assalafy-logo.webp';

const POSES: readonly AvatarState[] = [
  'waving',
  'thinking',
  'explaining',
  'excited',
  'concern',
  'approved',
];

const AVATAR_IMAGES: Record<AvatarState, string> = {
  waving: '/assets/waving-welcome.webp',
  thinking: '/assets/thinking.webp',
  explaining: '/assets/explaining.webp',
  excited: '/assets/excited.webp',
  concern: '/assets/concern.webp',
  approved: '/assets/approved-thumbs-up.webp',
};

const MOTION: Record<AvatarState, string> = {
  waving: 'stage-wave',
  thinking: 'stage-sway',
  explaining: 'stage-float',
  excited: 'stage-bounce',
  concern: 'stage-shake',
  approved: 'stage-pop',
};

const MOTION_CSS = `
  @keyframes stage-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
  @keyframes stage-sway { 0%, 100% { transform: rotate(-2.5deg); } 50% { transform: rotate(2.5deg) translateY(-3px); } }
  @keyframes stage-bounce { 0% { transform: translateY(0) scale(1); } 25% { transform: translateY(-12px) scale(1.05); } 50% { transform: translateY(0) scale(1); } 75% { transform: translateY(-5px) scale(1.02); } 100% { transform: translateY(0); } }
  @keyframes stage-shake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-5px) rotate(-2deg); } 40% { transform: translateX(5px) rotate(2deg); } 60% { transform: translateX(-3px); } 80% { transform: translateX(3px); } }
  @keyframes stage-wave { 0%, 100% { transform: rotate(0); } 15% { transform: rotate(-6deg); } 30% { transform: rotate(6deg); } 45% { transform: rotate(-4deg); } 60% { transform: rotate(3deg); } 75% { transform: rotate(0); } }
  @keyframes stage-glow { 0%, 100% { opacity: 0.4; transform: translateX(-50%) scale(1); } 50% { opacity: 0.85; transform: translateX(-50%) scale(1.2); } }
  @keyframes stage-pop { 0% { opacity: 0; transform: scale(0.92) translateY(6px); } 100% { opacity: 1; transform: scale(1) translateY(0); } }
  .stage-float { animation: stage-float 3.4s ease-in-out infinite; }
  .stage-sway { animation: stage-sway 1.5s ease-in-out infinite; }
  .stage-bounce { animation: stage-bounce 0.9s ease-out both; }
  .stage-shake { animation: stage-shake 0.7s ease-in-out both; }
  .stage-wave { animation: stage-wave 1.4s ease-in-out 2; transform-origin: 50% 90%; }
  .stage-pop { animation: stage-pop 0.3s cubic-bezier(0.16, 1, 0.3, 1) both; }
  .stage-glow { animation: stage-glow 3s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .stage-float, .stage-sway, .stage-bounce, .stage-shake, .stage-wave, .stage-pop, .stage-glow { animation: none; }
  }
`;

interface AvatarStageProps {
  emotion: AvatarState;
}

/**
 * The full-body avatar. It fills its parent, so the parent sets the size. All poses
 * stay mounted and cross-fade, so a change of mood never flickers.
 */
export function AvatarStage({ emotion }: AvatarStageProps) {
  const [missing, setMissing] = useState<AvatarState[]>([]);
  const shown = [emotion, ...POSES].find((pose) => !missing.includes(pose));

  return (
    <div className="relative h-full w-full">
      <style>{MOTION_CSS}</style>
      <div
        aria-hidden
        className="stage-glow pointer-events-none absolute bottom-2 left-1/2 h-20 w-20 rounded-full bg-amber-glow/25 blur-xl"
      />
      <div className={`relative h-full w-full ${MOTION[emotion]}`}>
        {shown === undefined && (
          <span className="absolute inset-0 flex items-end justify-center pb-3 text-lg font-bold text-amber-glow">
            AS
          </span>
        )}
        {POSES.map((pose) => (
          <img
            key={pose}
            src={AVATAR_IMAGES[pose]}
            alt=""
            onError={(event) => {
              const image = event.currentTarget;
              if (!image.dataset.fallbackUsed && pose === shown) {
                image.dataset.fallbackUsed = 'true';
                image.src = FALLBACK_IMAGE;
                return;
              }
              setMissing((current) => (current.includes(pose) ? current : [...current, pose]));
            }}
            className={`pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)] transition-opacity duration-300 ${
              pose === shown ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}
      </div>
    </div>
  );
}