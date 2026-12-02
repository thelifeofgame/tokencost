'use client';

import { useEffect, useState } from 'react';
import { trackEvent } from './analytics';

const seen = new Set<string>();

export function usePricingResult<T extends HTMLElement>(surface: 'home' | 'model' | 'calculator' | 'compare', ready: boolean) {
  const [element, setElement] = useState<T | null>(null);
  useEffect(() => {
    if (!ready || !element || seen.has(surface) || typeof IntersectionObserver === 'undefined') return;
    const key = `tc_pricing_result_${surface}`;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {
      // Fall back to memory when browser storage is unavailable.
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.25 || seen.has(surface)) return;
      seen.add(surface);
      try {
        sessionStorage.setItem(key, '1');
      } catch {
        // The in-memory set still deduplicates in-app navigation.
      }
      trackEvent('pricing_result_view', { source: surface });
      observer.disconnect();
    }, { threshold: 0.25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, ready, surface]);
  return setElement;
}
