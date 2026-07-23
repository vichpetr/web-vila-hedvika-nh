export async function encrypt(text: string, secretKey: string): Promise<string> {
  if (!text) return "";
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secretKey.padEnd(32).slice(0, 32)),
    { name: "AES-GCM" },
    false,
    ["encrypt"]
  );

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );

  const encryptedArray = new Uint8Array(encrypted);
  const result = new Uint8Array(iv.length + encryptedArray.length);
  result.set(iv);
  result.set(encryptedArray, iv.length);

  // Convert to base64
  return btoa(String.fromCharCode(...result));
}

export async function decrypt(encoded: string, secretKey: string): Promise<string> {
  if (!encoded) return "";
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  
  try {
    const binaryString = atob(encoded);
    const combined = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      combined[i] = binaryString.charCodeAt(i);
    }

    const iv = combined.slice(0, 12);
    const data = combined.slice(12);

    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secretKey.padEnd(32).slice(0, 32)),
      { name: "AES-GCM" },
      false,
      ["decrypt"]
    );

    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      data
    );

    return decoder.decode(decrypted);
  } catch (e) {
    console.error("Decryption failed:", e);
    return "";
  }
}

// --- Booking bypass tokens -------------------------------------------------
// An admin can issue a signed link that lets a guest book a short-notice stay
// (inside the window where the public web form refuses reservations). The token
// is a plain HMAC over its own expiry timestamp — nothing is stored server-side.

function base64UrlEncode(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

async function hmacSha256(secret: string, message: string): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return new Uint8Array(signature);
}

/** Creates a booking bypass token valid until `expiresAt` (unix ms). */
export async function createBookingToken(secret: string, expiresAt: number): Promise<string> {
  const payload = String(expiresAt);
  const signature = await hmacSha256(secret, `booking:${payload}`);
  return `${payload}.${base64UrlEncode(signature)}`;
}

/** Returns true when the token's signature matches and it has not expired. */
export async function verifyBookingToken(token: string, secret: string): Promise<boolean> {
  if (!token || !secret) return false;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return false;
  const expiresAt = parseInt(payload, 10);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;
  const expected = base64UrlEncode(await hmacSha256(secret, `booking:${payload}`));
  return signature === expected;
}
