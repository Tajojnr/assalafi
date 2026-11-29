import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { AvatarState } from '../../types';

const FALLBACK_IMAGE = '/assets/assalafy-logo.webp';

/** Milliseconds per typed character. */
const CHAR_MS = 14;
/** Pause after the greeting (the avatar keeps waving) and after each briefing line, in typing ticks. */
const GREETING_PAUSE_TICKS = 90;
const LINE_PAUSE_TICKS = 10;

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
  waving: 'ab-wave',
  thinking: 'ab-sway',
  explaining: 'ab-float',
  excited: 'ab-bounce',
  concern: 'ab-shake',
  approved: 'ab-pop',
};

const MOTION_CSS = `
  @keyframes ab-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
  @keyframes ab-sway { 0%, 100% { transform: rotate(-2.5deg); } 50% { transform: rotate(2.5deg) translateY(-3px); } }
  @keyframes ab-bounce { 0% { transform: translateY(0) scale(1); } 25% { transform: translateY(-14px) scale(1.05); } 50% { transform: translateY(0) scale(1); } 75% { transform: translateY(-6px) scale(1.02); } 100% { transform: translateY(0); } }
  @keyframes ab-shake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-5px) rotate(-2deg); } 40% { transform: translateX(5px) rotate(2deg); } 60% { transform: translateX(-3px); } 80% { transform: translateX(3px); } }
  @keyframes ab-wave { 0%, 100% { transform: rotate(0); } 15% { transform: rotate(-6deg); } 30% { transform: rotate(6deg); } 45% { transform: rotate(-4deg); } 60% { transform: rotate(3deg); } 75% { transform: rotate(0); } }
  @keyframes ab-glow { 0%, 100% { opacity: 0.4; transform: scale(1); } 50% { opacity: 0.85; transform: scale(1.2); } }
  @keyframes ab-pop { 0% { opacity: 0; transform: scale(0.92) translateY(6px); } 100% { opacity: 1; transform: scale(1) translateY(0); } }
  @keyframes ab-rise { 0% { opacity: 0; transform: translateY(4px); } 100% { opacity: 1; transform: translateY(0); } }
  .ab-float { animation: ab-float 3.4s ease-in-out infinite; }
  .ab-sway { animation: ab-sway 1.5s ease-in-out infinite; }
  .ab-bounce { animation: ab-bounce 0.9s ease-out both; }
  .ab-shake { animation: ab-shake 0.7s ease-in-out both; }
  .ab-wave { animation: ab-wave 1.4s ease-in-out 2; transform-origin: 50% 90%; }
  .ab-glow { animation: ab-glow 3s ease-in-out infinite; }
  .ab-pop { animation: ab-pop 0.3s cubic-bezier(0.16, 1, 0.3, 1) both; }
  .ab-rise { animation: ab-rise 0.25s ease-out both; }
  @media (prefers-reduced-motion: reduce) {
    .ab-float, .ab-sway, .ab-bounce, .ab-shake, .ab-wave, .ab-glow, .ab-pop, .ab-rise { animation: none; }
  }
`;

export type BriefingTone = 'good' | 'warn' | 'neutral';

export interface BriefingLine {
  id: string;
  /** Text shown to the admin, e.g. "Awaiting payment: 2 order(s) worth ₦2,310,000". */
  text: string;
  /** Tab to open when the admin taps the line. Leave out for a line that is information only. */
  tab?: string;
  /** Drives the avatar's pose: any 'warn' makes it look concerned, all 'good' makes it approve. */
  tone?: BriefingTone;
}

interface AdminBriefingAvatarProps {
  /** Opening line, e.g. "Assalamu alaykum. Daily report for As-salafi Gadgets Limited, Friday 27 Nov:" */
  greeting: string;
  lines: readonly BriefingLine[];
  /** True while data is loading: the avatar shows the thinking pose. */
  isLoading?: boolean;
  onNavigate: (tab: string) => void;
}

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface TypedBriefing {
  /** The visible part of each segment (greeting first, then every line). */
  visible: string[];
  /** Index of the segment being typed right now, or -1 once everything is typed. */
  activeIndex: number;
  isDone: boolean;
  skip: () => void;
}

/**
 * Types the segments one after another. It only runs once: after the first full
 * reveal (or a skip), later data refreshes show their text straight away.
 */
function useTypedBriefing(segments: readonly string[], isActive: boolean): TypedBriefing {
  const [tick, setTick] = useState(0);
  const [isDone, setIsDone] = useState(prefersReducedMotion);

  const pauseAfter = (index: number): number =>
    index === 0 ? GREETING_PAUSE_TICKS : LINE_PAUSE_TICKS;

  const totalTicks = segments.reduce(
    (sum, segment, index) => sum + segment.length + pauseAfter(index),
    0,
  );

  useEffect(() => {
    if (!isActive || isDone) return;
    if (tick >= totalTicks) {
      setIsDone(true);
      return;
    }
    const timer = setTimeout(() => setTick((current) => current + 1), CHAR_MS);
    return () => clearTimeout(timer);
  }, [isActive, isDone, tick, totalTicks]);

  let remaining = isDone ? Number.POSITIVE_INFINITY : tick;
  let activeIndex = -1;
  const visible = segments.map((segment, index) => {
    const shown = Math.max(0, Math.min(segment.length, remaining));
    if (activeIndex === -1 && shown < segment.length) activeIndex = index;
    remaining -= segment.length + pauseAfter(index);
    return segment.slice(0, shown);
  });

  return { visible, activeIndex, isDone, skip: () => setIsDone(true) };
}

/** Full-body figure. All poses stay mounted and cross-fade, so a change of mood never flickers. */
function AvatarFigure({ emotion }: { emotion: AvatarState }) {
  const [missing, setMissing] = useState<AvatarState[]>([]);
  const shown = [emotion, ...POSES].find((pose) => !missing.includes(pose));

  return (
    <div className="relative h-full w-full">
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
  );
}

function Caret() {
  return (
    <span
      aria-hidden
      className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-amber-glow"
    />
  );
}

function pickSettledPose(lines: readonly BriefingLine[]): AvatarState {
  if (lines.some((line) => line.tone === 'warn')) return 'concern';
  if (lines.length > 0 && lines.every((line) => line.tone === 'good')) return 'approved';
  return 'explaining';
}

const TONE_DOT: Record<BriefingTone, string> = {
  good: 'bg-emerald-400',
  warn: 'bg-amber-glow',
  neutral: 'bg-titanium-500',
};

export function AdminBriefingAvatar({
  greeting,
  lines,
  isLoading = false,
  onNavigate,
}: AdminBriefingAvatarProps) {
  const segments = [greeting, ...lines.map((line) => line.text)];
  const { visible, activeIndex, isDone, skip } = useTypedBriefing(segments, !isLoading);

  // Waves while the greeting types, "talks" while the lines type, then reacts to the numbers.
  const emotion: AvatarState = isLoading
    ? 'thinking'
    : !isDone
      ? activeIndex <= 0
        ? 'waving'
        : 'explaining'
      : pickSettledPose(lines);

  const fullText = segments.join(' ');

  return (
    <section
      aria-label="Daily briefing"
      className="relative overflow-hidden rounded-2xl border border-gunmetal-700 border-l-4 border-l-amber-glow bg-gunmetal-950 text-titanium-200 shadow-xl"
    >
      <style>{MOTION_CSS}</style>

      {/* Phones: avatar on top, bubble full width below. From sm up: avatar left, bubble right. */}
      <div className="flex flex-col items-start gap-1 px-3 pt-4 sm:flex-row sm:items-end sm:gap-4 sm:px-5 sm:pt-5">
        {/* Avatar */}
        <div className="relative ml-2 h-32 w-24 flex-shrink-0 sm:ml-0 sm:h-52 sm:w-36">
          <div
            aria-hidden
            className="ab-glow pointer-events-none absolute bottom-2 left-1/2 h-20 w-20 -translate-x-1/2 rounded-full bg-amber-glow/25 blur-xl sm:h-28 sm:w-28"
          />
          <div key={emotion} className={`relative h-full w-full ${MOTION[emotion]}`}>
            <AvatarFigure emotion={emotion} />
          </div>
        </div>

        {/* Speech bubble */}
        <div className="relative mb-3 w-full min-w-0 sm:mb-5 sm:w-auto sm:flex-1">
          {/* Screen readers get the whole briefing once, instead of letter by letter. */}
          <p className="sr-only" aria-live="polite">
            {isLoading ? 'Checking the shop' : fullText}
          </p>

          <div className="rounded-2xl border border-gunmetal-700/80 bg-gunmetal-900 px-4 py-3.5 shadow-lg">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="flex h-6 w-6 items-center justify-center rounded-md border border-amber-glow/50 bg-gunmetal-800 text-[10px] font-bold text-amber-glow"
                >
                  AS
                </span>
                <p className="text-[11px] font-bold uppercase tracking-widest text-titanium-400">
                  Daily briefing
                </p>
              </div>
              {!isLoading && !isDone && (
                <button
                  type="button"
                  onClick={skip}
                  className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-titanium-500 transition-colors hover:text-amber-glow"
                >
                  Skip
                </button>
              )}
            </div>

            {isLoading ? (
              <p className="flex items-center gap-2 text-sm font-medium text-titanium-100">
                <span>Checking the shop</span>
                <span className="inline-flex gap-1">
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-glow"
                      style={{ animationDelay: `${dot * 200}ms` }}
                    />
                  ))}
                </span>
              </p>
            ) : (
              <div aria-hidden={!isDone}>
                <p className="min-h-[1.5rem] text-sm font-medium leading-relaxed text-titanium-100">
                  {visible[0]}
                  {activeIndex === 0 && <Caret />}
                </p>

                <ul className="mt-2.5 space-y-1">
                  {lines.map((line, index) => {
                    const segmentIndex = index + 1;
                    const typed = visible[segmentIndex] ?? '';
                    const isTyping = activeIndex === segmentIndex;
                    const isFullyTyped = typed.length === line.text.length;

                    // A line stays hidden until the typing reaches it.
                    if (typed.length === 0 && !isTyping) return null;

                    const tone = line.tone ?? 'neutral';
                    const isLink = line.tab !== undefined && isFullyTyped;
                    const content = (
                      <>
                        <span
                          aria-hidden
                          className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${TONE_DOT[tone]}`}
                        />
                        <span className="min-w-0 flex-1 text-left">
                          {typed}
                          {isTyping && <Caret />}
                        </span>
                        {isLink && (
                          <ChevronRight
                            aria-hidden
                            className="mt-0.5 h-4 w-4 flex-shrink-0 text-titanium-500 transition-colors group-hover:text-amber-glow"
                          />
                        )}
                      </>
                    );
                    const rowClass =
                      'flex w-full items-start gap-2.5 rounded-lg px-1.5 py-1.5 text-[13px] leading-snug sm:px-2';

                    return (
                      <li key={line.id} className={isDone ? undefined : 'ab-rise'}>
                        {isLink ? (
                          <button
                            type="button"
                            onClick={() => onNavigate(line.tab as string)}
                            className={`${rowClass} group text-titanium-200 transition-colors hover:bg-gunmetal-800 hover:text-titanium-100`}
                          >
                            {content}
                          </button>
                        ) : (
                          <div className={`${rowClass} text-titanium-300`}>{content}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {/* Bubble tail: points up at the avatar on phones, left at him from sm up. */}
          <span
            aria-hidden
            className="absolute -top-1.5 left-10 h-3 w-3 rotate-45 border-l border-t border-gunmetal-700/80 bg-gunmetal-900 sm:-left-1.5 sm:top-auto sm:bottom-5 sm:border-b sm:border-t-0"
          />
        </div>
      </div>
    </section>
  );
}