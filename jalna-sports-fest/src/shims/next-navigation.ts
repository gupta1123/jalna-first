import { useEffect, useMemo, useState } from 'react';
import { withBase, withoutBase } from '../carnival/base';

/** The few Next.js routing hooks the carnival code uses, backed by the browser's own history. */
const here = () => (typeof window === 'undefined' ? '/' : withoutBase(window.location.pathname));

export function usePathname() {
  const [path, setPath] = useState(here);
  useEffect(() => {
    const update = () => setPath(here());
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  return path;
}

export function useRouter() {
  return useMemo(() => ({
    push(href: string) {
      window.history.pushState({}, '', withBase(href));
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo(0, 0);
    },
  }), []);
}
