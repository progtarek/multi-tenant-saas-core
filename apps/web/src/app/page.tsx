import { Button } from '@sword/ui';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-bold">Sword · Web</h1>
      <p className="text-muted-foreground">Multi-tenant SaaS core — Phase 1 foundation.</p>
      <Button>Get started</Button>
    </main>
  );
}
