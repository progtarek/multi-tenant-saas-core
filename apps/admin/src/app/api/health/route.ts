export const dynamic = 'force-static';

/** Liveness/health check. Used by the CI smoke test. */
export function GET() {
  return Response.json({ status: 'ok', app: 'admin' });
}
