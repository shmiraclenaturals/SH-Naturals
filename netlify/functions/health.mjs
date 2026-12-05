export const handler = async () => {
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify({
      status: 'ok',
      runtime: 'netlify-functions',
      geminiConfigured: Boolean((process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim()),
      timestamp: new Date().toISOString(),
    }),
  };
};
