'use client';

import { useEffect, useSyncExternalStore, type ReactNode } from 'react';

const start = Date.parse('2026-12-31T18:00:00+05:30');
const midnight = Date.parse('2027-01-01T00:00:00+05:30');
const quiet = Date.parse('2027-01-06T00:00:00+05:30');
const end = Date.parse('2027-01-08T00:00:00+05:30');
const tag = 'midnight-show-2027';

function phase() {
  if (location.pathname !== '/' || location.hash) return 'off';
  if (new URLSearchParams(location.search).get('celebrate') === '2027') return 'review';
  const now = Date.now();
  if (now < start || now >= end) {
    // Skip the blocking welcome on a television, even with storage disabled.
    if (document.documentElement.hasAttribute('data-tv')) return 'plain';
    return 'off';
  }
  if (now < midnight) return 'countdown';
  return now < quiet ? 'live' : 'quiet';
}

function subscribe(notify: () => void) {
  let timer: number | undefined;
  function check() {
    window.clearTimeout(timer);
    const now = Date.now();
    const next = [start, midnight, quiet, end].find((boundary) => boundary > now);
    if (next && next - now < 2147483647) timer = window.setTimeout(check, next - now + 10);
    notify();
  }
  check();
  document.addEventListener('visibilitychange', check);
  window.addEventListener('pageshow', check);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', check);
    window.removeEventListener('pageshow', check);
  };
}

const initial = () => 'off';

// Replace only the existing welcome experience. The page underneath stays mounted.
export function NewYearEntry({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(subscribe, phase, initial);
  useEffect(() => {
    if (mode === 'plain' || document.querySelector('[data-show-fallback]')) return;
    if (mode === 'off' || !window.customElements || !window.HTMLDialogElement) return;
    const element = document.createElement(tag);
    element.dataset.mode = mode;
    document.body.append(element);
    if (!customElements.get(tag) && !document.querySelector('script[data-midnight2027]')) {
      const script = document.createElement('script');
      script.type = 'module';
      script.dataset.midnight2027 = '';
      script.src = '/new-year-2027/main.mjs?v=2';
      script.onerror = () => script.remove();
      document.head.append(script);
    }
    return () => element.remove();
  }, [mode]);
  return mode === 'off' ? children : null;
}
