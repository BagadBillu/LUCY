// One small function for every request to the server.
export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error || (status === 429 ? 'Too many tries. Please wait a few minutes and try again.' : 'Something went wrong. Please try again.'));
    this.status = status;
    this.body = body || {};
  }
}

export async function api(path, { method = 'GET', body, signal, raw } = {}) {
  if (__DEMO__) {
    // The phone demo has no server: the same rules run inside the page.
    const { demoRequest } = await import('./demo.js');
    const r = await demoRequest({ method, path, body: raw || body });
    if (r.status >= 400) throw new ApiError(r.status, r.body);
    return r.body;
  }
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method, signal, credentials: 'same-origin',
      headers: raw ? { 'Content-Type': raw.type || 'application/octet-stream' } : body !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: raw || (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError(0, { error: 'The website could not be reached. Please check your internet connection and try again.' });
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}
export const post = (path, body = {}) => api(path, { method: 'POST', body });
