'use client';

import type { ComponentProps } from 'react';
import { useRouter } from 'next/navigation';
import { withBase } from './base';

export default function SiteLink({ href, onClick, ...props }: ComponentProps<'a'>) {
  const router = useRouter();
  return (
    <a
      {...props}
      href={href ? withBase(href) : href}
      onClick={event => {
        onClick?.(event);
        if (
          !href || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          props.target || props.download
        ) return;
        event.preventDefault();
        router.push(href);
      }}
    />
  );
}
