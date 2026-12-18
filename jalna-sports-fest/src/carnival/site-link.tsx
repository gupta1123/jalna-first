import type { ComponentProps } from 'react';
import { withBase } from './base';

// Each destination is an Astro document, including the non-React Carnival home.
export default function SiteLink({ href, ...props }: ComponentProps<'a'>) {
  return <a {...props} href={href ? withBase(href) : href} />;
}
