export function getApiBase(): string {
  return String(((import.meta as any).env?.VITE_API_BASE_URL || '')).replace(/\/+$/, '');
}

export function getApiUrl(endpoint: string): string {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${getApiBase()}${cleanEndpoint}`;
}
