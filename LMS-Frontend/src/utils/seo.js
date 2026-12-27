import { useEffect } from 'react';

const DEFAULT_TITLE = 'Readsify — Your Next Chapter Starts Here';
const DEFAULT_DESCRIPTION =
  'Discover English novels, meaningful stories and a beautiful digital reading experience with Readsify.';

const upsertMeta = (attrName, attrValue, content) => {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

export const usePageMeta = ({ title = DEFAULT_TITLE, description = DEFAULT_DESCRIPTION, path = '/' } = {}) => {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);

    if (typeof window !== 'undefined') {
      const origin = window.location.origin;
      const canonicalUrl = `${origin}${path.startsWith('/') ? path : `/${path}`}`;
      let canonical = document.head.querySelector('link[rel="canonical"]');
      if (!canonical) {
        canonical = document.createElement('link');
        canonical.setAttribute('rel', 'canonical');
        document.head.appendChild(canonical);
      }
      canonical.setAttribute('href', canonicalUrl);
      upsertMeta('property', 'og:url', canonicalUrl);
    }
  }, [title, description, path]);
};
