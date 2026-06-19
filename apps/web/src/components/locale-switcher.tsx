'use client';

import { routing, usePathname, useRouter } from '@sword/i18n';
import { useLocale } from 'next-intl';
import { useTransition } from 'react';

export function LocaleSwitcher() {
  const pathname = usePathname();
  const router = useRouter();
  const active = useLocale();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-1 text-sm" aria-label="Language">
      {routing.locales.map((locale) => (
        <button
          key={locale}
          type="button"
          disabled={locale === active || isPending}
          onClick={() => startTransition(() => router.replace(pathname, { locale }))}
          className="hover:bg-accent rounded-md px-2 py-1 disabled:font-semibold disabled:opacity-100"
        >
          {locale.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
