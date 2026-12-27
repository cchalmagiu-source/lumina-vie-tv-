import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ORGANIZATION } from '../data/siteData';

interface RouterContextValue {
  path: string;
  navigate: (to: string) => void;
}

const RouterContext = createContext<RouterContextValue>({
  path: '/',
  navigate: () => {},
});

function normalizePath(rawPath: string): string {
  if (!rawPath) return '/';
  const cleaned = rawPath.split('?')[0].split('#')[0].replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [path, setPath] = useState<string>(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const handlePopState = () => {
      setPath(normalizePath(window.location.pathname));
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const target = normalizePath(to);
    if (target !== normalizePath(window.location.pathname)) {
      window.history.pushState({}, '', target);
    }
    setPath(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <RouterContext.Provider value={{ path, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  return useContext(RouterContext);
}

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
  children: React.ReactNode;
}

export function Link({ to, onClick, children, ...props }: LinkProps) {
  const { navigate } = useRouter();

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    onClick?.(event);
    navigate(to);
  };

  return (
    <a href={to} onClick={handleClick} {...props}>
      {children}
    </a>
  );
}

export function usePageSeo(title: string, description: string, canonicalPath?: string) {
  useEffect(() => {
    const fullTitle = title.includes(ORGANIZATION.brandName)
      ? title
      : `${title} – ${ORGANIZATION.brandName}`;
    document.title = fullTitle;

    const ensureMeta = (
      selector: string,
      attrName: 'name' | 'property',
      key: string,
      content: string
    ) => {
      let element = document.querySelector<HTMLMetaElement>(selector);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attrName, key);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    const normalized = canonicalPath ? normalizePath(canonicalPath) : normalizePath(window.location.pathname);
    const isAdminRoute = normalized === '/admin';
    const robotsValue = isAdminRoute
      ? 'noindex, nofollow'
      : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

    ensureMeta('meta[name="description"]', 'name', 'description', description);
    ensureMeta('meta[name="robots"]', 'name', 'robots', robotsValue);
    ensureMeta('meta[name="googlebot"]', 'name', 'googlebot', robotsValue);
    ensureMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    ensureMeta('meta[property="og:description"]', 'property', 'og:description', description);
    ensureMeta(
      'meta[property="og:image"]',
      'property',
      'og:image',
      'https://luminavietv.ro/og-lumina-vie-tv.jpg'
    );
    ensureMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    ensureMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    ensureMeta(
      'meta[name="twitter:image"]',
      'name',
      'twitter:image',
      'https://luminavietv.ro/og-lumina-vie-tv.jpg'
    );

    const url = `https://luminavietv.ro${normalized === '/' ? '/' : normalized}`;
    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', url);
    ensureMeta('meta[property="og:url"]', 'property', 'og:url', url);

    // Date structurate BreadcrumbList pentru paginile interioare (ajută Google și AI Overviews)
    const ldId = 'lvtv-dynamic-breadcrumb-ld';
    let script = document.getElementById(ldId) as HTMLScriptElement | null;
    if (normalized === '/' || isAdminRoute) {
      script?.remove();
    } else {
      const cleanLabel = title
        .replace(/\s*[–|—-]\s*Lumina Vie TV.*$/i, '')
        .trim();
      const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Acasă',
            item: 'https://luminavietv.ro/',
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: cleanLabel || title,
            item: url,
          },
        ],
      };
      if (!script) {
        script = document.createElement('script');
        script.id = ldId;
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(jsonLd);
    }
  }, [title, description, canonicalPath]);
}
