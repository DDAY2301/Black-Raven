const allowed = new Map([
  ['/health', ['GET']],
  ['/ready', ['GET']],
  ['/contact', ['POST', 'OPTIONS']]
]);

const error = (status, message, headers = {}) => Response.json(
  { error: message },
  { status, headers: { 'cache-control': 'no-store', ...headers } }
);

export async function onRequest({ request, env }) {
  const methods = allowed.get(new URL(request.url).pathname);
  if (!methods) return error(404, 'Not found');
  if (!methods.includes(request.method)) {
    return error(405, 'Method not allowed', { allow: methods.join(', ') });
  }
  if (typeof env?.CONTACT_WORKER?.fetch !== 'function') {
    return error(503, 'Contact service not configured');
  }
  try {
    // Preserve the request (Origin, method, body and Cloudflare's trusted headers).
    // CORS, validation, throttling and SMTP remain in the bound Worker.
    return await env.CONTACT_WORKER.fetch(request);
  } catch {
    return error(502, 'Contact service unavailable');
  }
}
