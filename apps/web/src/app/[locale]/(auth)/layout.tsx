import type { ReactNode } from 'react';
import { LocaleSwitcher } from '@/components/locale-switcher';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center p-6">
      <div className="absolute end-4 top-4">
        <LocaleSwitcher />
      </div>
      {children}
    </div>
  );
}
