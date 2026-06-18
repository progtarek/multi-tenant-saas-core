import { Button } from '@sword/ui';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-bold">Sword · Admin</h1>
      <p className="text-muted-foreground">Super-admin dashboard — Phase 1 foundation.</p>
      <Button variant="outline">Open console</Button>
    </main>
  );
}
