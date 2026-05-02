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
