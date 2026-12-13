import { useCallback, useRef } from 'react';

export function useScrollReveal() {
  const observer = useRef<IntersectionObserver | null>(null);

  return useCallback((card: HTMLElement | null) => {
    if (!card || card.hasAttribute('data-scroll-revealed') || typeof IntersectionObserver === 'undefined') return;

    const activeObserver = observer.current ??= new IntersectionObserver((entries, current) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-scroll-revealed', '');
        current.unobserve(entry.target);
      }
    });

    activeObserver.observe(card);
    return () => activeObserver.unobserve(card);
  }, []);
}
