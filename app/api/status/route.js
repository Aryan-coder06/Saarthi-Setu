export async function GET() {
  const engineUrl = process.env.RULE_ENGINE_URL || 'http://127.0.0.1:3000/api/v1/match';
  const healthUrl = new URL('/health', engineUrl);
  try {
    // This request also wakes a sleeping Render instance. Keep it short so the UI can show progress.
    const response = await fetch(healthUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    return Response.json({
      status: response.ok ? 'ready' : 'starting',
      aiConfigured: Boolean(process.env.SARVAM_API_KEY),
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({
      status: 'starting',
      aiConfigured: Boolean(process.env.SARVAM_API_KEY),
    }, { headers: { 'Cache-Control': 'no-store' } });
  }
}
