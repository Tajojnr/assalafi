import { useEffect, useState } from 'react';

/** Milliseconds per typed character. */
const CHAR_MS = 16;

const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Typewriter {
  /** The part of the text typed so far. */
  shown: string;
  isDone: boolean;
}

/** Types `text` one character at a time, and starts again whenever the text changes. */
export function useTypewriter(text: string): Typewriter {
  const [progress, setProgress] = useState({ text: '', count: 0 });
  const count = progress.text === text ? progress.count : 0;
  const isDone = count >= text.length;

  useEffect(() => {
    if (isDone) return;
    if (prefersReducedMotion()) {
      setProgress({ text, count: text.length });
      return;
    }
    const timer = setTimeout(() => setProgress({ text, count: count + 1 }), CHAR_MS);
    return () => clearTimeout(timer);
  }, [text, count, isDone]);

  return { shown: text.slice(0, count), isDone };
}