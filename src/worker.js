const encoder = new TextEncoder();

function toBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function constantTimeEqual(left, right) {
  const a = encoder.encode(left);
  const b = encoder.encode(right);
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) {
    diff |= (a[i % (a.length || 1)] || 0) ^ (b[i % (b.length || 1)] || 0);
  }
  return diff === 0;
}

function unauthorized() {
  return new Response("Authentication required.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="SKYR Investment Dashboard", charset="UTF-8"',
      "Cache-Control": "no-store, private",
      "Content-Type": "text/plain; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer"
    }
  });
}

export default {
  async fetch(request, env) {
    // Fail closed if secrets have not been configured.
    if (!env.BASIC_AUTH_USERNAME || !env.BASIC_AUTH_PASSWORD) {
      return new Response("Dashboard authentication is not configured.", {
        status: 503,
        headers: { "Cache-Control": "no-store" }
      });
    }

    const authorization = request.headers.get("Authorization") || "";
    const supplied = authorization.startsWith("Basic ")
      ? authorization.slice(6)
      : "";

    const expected = toBase64(
      encoder.encode(env.BASIC_AUTH_USERNAME + ":" + env.BASIC_AUTH_PASSWORD)
    );

    if (!supplied || !constantTimeEqual(supplied, expected)) {
      return unauthorized();
    }

    // Authentication runs before every static asset, including JSON and JS.
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    headers.set("X-Frame-Options", "DENY");
    headers.set("Cache-Control", "private, no-store");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
};
