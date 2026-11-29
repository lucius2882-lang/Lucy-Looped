import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * The kill switch's passcode (v25, her word: "Needs a passcode to
 * flip kill switch"). The kill is the guarded act of the house:
 * flipping it — to kill OR to revive — demands her passcode first,
 * so nobody else's hand can throw or lift the stop.
 *
 * Storage, stated plainly: the record lives ONLY on this device,
 * in the app's AsyncStorage, and it is never transmitted anywhere
 * (this app makes no network calls). The passcode itself is never
 * stored — only a salted, iterated SHA-256 hash of it: a random
 * 128-bit salt, 4096 rounds. Anyone reading the stored record
 * gets a salt and a hash, never the code. There is no recovery
 * path by design: forgetting the code means the kill, once thrown,
 * can only be lifted by her remembering it — the same discipline
 * as the founding Override.
 *
 * The hash is computed by the small self-contained SHA-256 below
 * because the shell's dependency set is frozen; it is verified
 * against the standard test vectors in development.
 */

const STORAGE_KEY = "lucy-looped.kill-passcode.v1";
const ITERATIONS = 4096;

type PasscodeRecord = { v: 1; salt: string; iterations: number; hash: string };

/* ---------------- SHA-256 (FIPS 180-4), self-contained ---------------- */

const K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr(x: number, n: number) {
  return ((x >>> n) | (x << (32 - n))) >>> 0;
}

function utf8Bytes(text: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let code = text.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
        i++;
        bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      } else {
        bytes.push(0xef, 0xbf, 0xbd);
      }
    } else {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return bytes;
}

export function sha256Hex(message: string): string {
  const bytes = utf8Bytes(message);
  const bitLength = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  // 64-bit length, big-endian (high word is 0 for any realistic input)
  bytes.push(0, 0, 0, 0, (bitLength >>> 24) & 0xff, (bitLength >>> 16) & 0xff, (bitLength >>> 8) & 0xff, bitLength & 0xff);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Array<number>(64);

  for (let block = 0; block < bytes.length; block += 64) {
    for (let t = 0; t < 16; t++) {
      const i = block + t * 4;
      w[t] = ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t++) {
      const s0 = (rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3)) >>> 0;
      const s1 = (rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10)) >>> 0;
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let t = 0; t < 64; t++) {
      const s1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
      const ch = ((e & f) ^ (~e & g)) >>> 0;
      const temp1 = (h + s1 + ch + K[t] + w[t]) >>> 0;
      const s0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (s0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map(part => part.toString(16).padStart(8, "0"))
    .join("");
}

/* ---------------- The record ---------------- */

function randomSaltHex(): string {
  let salt = "";
  for (let i = 0; i < 16; i++) {
    salt += Math.floor(Math.random() * 256).toString(16).padStart(2, "0");
  }
  return salt;
}

function derive(passcode: string, salt: string, iterations: number): string {
  let hash = sha256Hex(`${salt}:${passcode}`);
  for (let round = 1; round < iterations; round++) {
    hash = sha256Hex(`${hash}:${salt}`);
  }
  return hash;
}

async function loadRecord(): Promise<PasscodeRecord | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const record = JSON.parse(raw) as PasscodeRecord;
    if (record.v !== 1 || typeof record.salt !== "string" || typeof record.hash !== "string") return null;
    return record;
  } catch {
    return null;
  }
}

export async function hasKillPasscode(): Promise<boolean> {
  return (await loadRecord()) !== null;
}

export async function setKillPasscode(passcode: string): Promise<void> {
  const salt = randomSaltHex();
  const record: PasscodeRecord = { v: 1, salt, iterations: ITERATIONS, hash: derive(passcode, salt, ITERATIONS) };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(record));
}

export async function verifyKillPasscode(passcode: string): Promise<boolean> {
  const record = await loadRecord();
  if (!record) return false;
  const candidate = derive(passcode, record.salt, record.iterations);
  // Full-length comparison, no early exit on the first difference.
  let diff = candidate.length ^ record.hash.length;
  for (let i = 0; i < Math.max(candidate.length, record.hash.length); i++) {
    diff |= (candidate.charCodeAt(i) || 0) ^ (record.hash.charCodeAt(i) || 0);
  }
  return diff === 0;
}
