// The section is served under /sports-fest, so paths written as "/about" or "/jalna-first.png" need that prefix.
const BASE = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
export const withBase = (path: string) => (/^(https?:)?\/\//.test(path) || path.startsWith('#') || path.startsWith('mailto:') || !path.startsWith('/') ? path : `${BASE}${path === '/' ? '/' : path}`);
export const withoutBase = (path: string) => (BASE && path.startsWith(BASE) ? path.slice(BASE.length) || '/' : path);
export const asset = withBase;
