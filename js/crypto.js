// Real Web Crypto API (ECDSA P-256 + SHA-256) with pure-JS SHA-256 fallback
// so LAN HTTP access (http://192.168.x.x:8080) works even without a secure HTTPS context.

const KEYS_STORAGE = 'mediqueue_ecdsa_keys_v1';

function hasSubtleCrypto() {
  return typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.subtle !== 'undefined';
}

function toBase64Url(uint8) {
  let str = '';
  for (let i = 0; i < uint8.length; i++) str += String.fromCharCode(uint8[i]);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64u) {
  let b64 = b64u.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

// Pure-JS SHA-256 fallback for non-HTTPS LAN origins where crypto.subtle is unavailable
function pureSha256Bytes(bytes) {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ]);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const dv = new DataView(padded.buffer);
  dv.setUint32(paddedLen - 4, bitLen >>> 0, false);
  dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);

  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const w = new Uint32Array(64);
  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ ((~e) & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }
  const out = new Uint8Array(32);
  const outDv = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) outDv.setUint32(i * 4, H[i], false);
  return out;
}

export async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const bytes = hasSubtleCrypto()
    ? new Uint8Array(await crypto.subtle.digest('SHA-256', data))
    : pureSha256Bytes(data);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function loadAllKeys() {
  try {
    return JSON.parse(localStorage.getItem(KEYS_STORAGE) || '{}');
  } catch {
    return {};
  }
}

export async function ensureHospitalKeyPair(hospitalId) {
  const store = await loadAllKeys();
  if (store[hospitalId]) {
    if (hasSubtleCrypto() && store[hospitalId].mode === 'ecdsa') return store[hospitalId];
    if (!hasSubtleCrypto() && store[hospitalId].mode === 'lan-hmac') return store[hospitalId];
  }

  if (hasSubtleCrypto()) {
    const keyPair = await crypto.subtle.generateKey(
      { name: 'ECDSA', namedCurve: 'P-256' },
      true,
      ['sign', 'verify']
    );
    const publicJwk = await crypto.subtle.exportKey('jwk', keyPair.publicKey);
    const privateJwk = await crypto.subtle.exportKey('jwk', keyPair.privateKey);
    store[hospitalId] = { mode: 'ecdsa', publicJwk, privateJwk, createdAt: Date.now() };
  } else {
    // Non-HTTPS LAN fallback key
    const secret = `${hospitalId}-${Math.random().toString(36).slice(2)}-${Date.now()}`;
    store[hospitalId] = {
      mode: 'lan-hmac',
      publicJwk: { alg: 'LAN-SHA256', verifySecret: secret },
      privateJwk: { alg: 'LAN-SHA256', signSecret: secret },
      createdAt: Date.now()
    };
  }
  localStorage.setItem(KEYS_STORAGE, JSON.stringify(store));
  return store[hospitalId];
}

export async function getHospitalPublicKey(hospitalId) {
  const pair = await ensureHospitalKeyPair(hospitalId);
  return pair.publicJwk;
}

export async function signAppointmentPayload(hospitalId, payloadObj) {
  const pair = await ensureHospitalKeyPair(hospitalId);
  const payloadStr = JSON.stringify(payloadObj);

  if (hasSubtleCrypto() && pair.mode === 'ecdsa') {
    const privateKey = await crypto.subtle.importKey(
      'jwk',
      pair.privateJwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['sign']
    );
    const bytes = new TextEncoder().encode(payloadStr);
    const sigBuf = await crypto.subtle.sign(
      { name: 'ECDSA', hash: { name: 'SHA-256' } },
      privateKey,
      bytes
    );
    const sig = toBase64Url(new Uint8Array(sigBuf));
    return JSON.stringify({ p: payloadObj, s: sig });
  }

  const macBytes = pureSha256Bytes(new TextEncoder().encode(`${pair.privateJwk.signSecret}:${payloadStr}`));
  return JSON.stringify({ p: payloadObj, s: toBase64Url(macBytes) });
}

export async function verifySignedQrLocally(qrJsonString, cachedPublicKeys) {
  let envelope;
  try {
    envelope = JSON.parse(qrJsonString);
  } catch {
    return { status: 'Invalid', reason: 'Malformed QR JSON payload.' };
  }

  if (!envelope || !envelope.p || !envelope.s) {
    return { status: 'Invalid', reason: 'Missing payload or cryptographic signature.' };
  }

  const p = envelope.p;
  const pubJwk = cachedPublicKeys[p.h];
  if (!pubJwk) {
    return {
      status: 'Invalid',
      reason: `No cached public key for hospital ${p.h}. Sync keys online first.`
    };
  }

  try {
    const payloadStr = JSON.stringify(p);
    if (pubJwk.alg === 'LAN-SHA256') {
      const expected = toBase64Url(
        pureSha256Bytes(new TextEncoder().encode(`${pubJwk.verifySecret}:${payloadStr}`))
      );
      if (envelope.s !== expected) {
        return {
          status: 'Invalid',
          reason: 'Signature verification FAILED (payload tampered or forged).'
        };
      }
    } else {
      if (!hasSubtleCrypto()) {
        return {
          status: 'Invalid',
          reason: 'ECDSA verification requires HTTPS or localhost (browser blocked crypto.subtle over plain HTTP).'
        };
      }
      const publicKey = await crypto.subtle.importKey(
        'jwk',
        pubJwk,
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['verify']
      );
      const payloadBytes = new TextEncoder().encode(payloadStr);
      const sigBytes = fromBase64Url(envelope.s);
      const ok = await crypto.subtle.verify(
        { name: 'ECDSA', hash: { name: 'SHA-256' } },
        publicKey,
        sigBytes,
        payloadBytes
      );
      if (!ok) {
        return {
          status: 'Invalid',
          reason: 'ECDSA P-256 signature verification FAILED (payload tampered or forged).'
        };
      }
    }
  } catch (err) {
    return { status: 'Invalid', reason: `Signature check error: ${err.message}` };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof p.e === 'number' && nowSec > p.e) {
    return {
      status: 'Expired',
      reason: `Appointment QR expired at ${new Date(p.e * 1000).toLocaleTimeString()}.`,
      payload: p
    };
  }

  return {
    status: 'Valid',
    reason: 'Signature verified offline against cached hospital public key.',
    payload: p
  };
}
