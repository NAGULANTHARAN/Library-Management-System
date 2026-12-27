import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Globally resets scroll position on route pathname changes while preserving
 * intentional same-page anchor navigation (when a hash is present).
 */
export const ScrollToTop = () => {
  const { pathname, hash } = useLocation();

  useLayoutEffect(() => {
    if (hash) {
      const targetId = hash.replace('#', '');
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    const customContainers = document.querySelectorAll('[data-scroll-container="true"]');
    customContainers.forEach((node) => {
      node.scrollTop = 0;
    });
  }, [pathname, hash]);

  return null;
};
