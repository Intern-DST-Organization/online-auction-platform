'use client';

import { type FormEvent, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SearchIcon } from './HeaderIcons';
import { HEADER_COPY, HEADER_ROUTES } from './header-config';

interface HeaderSearchProps {
  className?: string;
  onSubmitted?: () => void;
}

export function HeaderSearch({ className = '', onSubmitted }: HeaderSearchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    const target = trimmed
      ? `${HEADER_ROUTES.auctions}?q=${encodeURIComponent(trimmed)}`
      : HEADER_ROUTES.auctions;
    router.push(target);
    onSubmitted?.();
  }

  return (
    <form
      role="search"
      aria-label={HEADER_COPY.searchLabel}
      onSubmit={handleSubmit}
      className={`relative ${className}`}
    >
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-outline" />
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={HEADER_COPY.searchPlaceholder}
        aria-label={HEADER_COPY.searchLabel}
        className="h-9 w-full rounded-lg border border-transparent bg-surface-low pr-3 pl-9 text-sm text-on-surface placeholder:text-outline transition-colors focus:border-primary/40 focus:bg-white focus:ring-2 focus:ring-primary/15 focus:outline-none"
      />
    </form>
  );
}

export function HeaderSearchFallback({ className = '' }: { className?: string }) {
  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-outline" />
      <div className="flex h-9 w-full items-center rounded-lg bg-surface-low pr-3 pl-9 text-sm text-outline">
        {HEADER_COPY.searchPlaceholder}
      </div>
    </div>
  );
}
