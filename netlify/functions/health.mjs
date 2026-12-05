export const handler = async () => {
  const rawKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.API_KEY ||
    '';
  const configured = Boolean(rawKey.replace(/^["']|["']$/g, '').trim());

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify({
      status: 'ok',
      runtime: 'netlify-functions',
      geminiConfigured: configured,
      hint: configured
        ? 'Gemini API key is active on Netlify Functions.'
        : 'Add GEMINI_API_KEY under Netlify Site configuration > Environment variables (Functions scope), then run Deploys > Trigger deploy > Clear cache and deploy site.',
      timestamp: new Date().toISOString(),
    }),
  };
};

