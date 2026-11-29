import { useEffect } from 'react';
import type { JsonLd } from './structured-data';

const SCRIPT_ID = 'page-structured-data';

/** Writes the page's JSON-LD into the head, replacing the previous page's block. */
export function useStructuredData(blocks: readonly JsonLd[]): void {
  const serialised = JSON.stringify(blocks);

  useEffect(() => {
    document.getElementById(SCRIPT_ID)?.remove();
    if (serialised === '[]') return;

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.type = 'application/ld+json';
    script.textContent = serialised;
    document.head.appendChild(script);

    return () => script.remove();
  }, [serialised]);
}