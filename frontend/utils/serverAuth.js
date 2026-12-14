/**
 * Server-only auth helpers: short-lived, address-bound, single-use nonces.
 * Never import this module into a client component.
 */
import crypto from "crypto";
import { ethers } from "ethers";

const TOKEN_TTL_MS = 5 * 60 * 1000;
const USED_NONCE_MAX = 5000;
const usedNonces = new Map(); // nonceId -> expiry (per process)

// Dev fallback only. Production must set AUTH_NONCE_SECRET.
let devSecret = null;
function getSecret() {
  const secret = process.env.AUTH_NONCE_SECRET || process.env.NEXTAUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_NONCE_SECRET is not configured");
  }
  if (!devSecret) devSecret = crypto.randomBytes(32).toString("hex");
  return devSecret;
}

function mac(payload) {
  return crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
}

export function normalizeAddress(address) {
  if (typeof address !== "string" || !ethers.isAddress(address)) {
    throw new Error("Invalid wallet address");
  }
  return ethers.getAddress(address);
}

function cleanupUsed() {
  const now = Date.now();
  for (const [id, exp] of usedNonces) if (exp <= now) usedNonces.delete(id);
  while (usedNonces.size > USED_NONCE_MAX) {
    usedNonces.delete(usedNonces.keys().next().value);
  }
}

function buildMessage(c) {
  return [
    "VeriChain Authentication", "",
    `Address: ${c.address}`,
    `Purpose: ${c.purpose}`,
    `Nonce: ${c.nonceId}`,
    `Issued At: ${new Date(c.iat).toISOString()}`,
    `Expires At: ${new Date(c.exp).toISOString()}`,
    "", "Sign this message to authorize this request.",
  ].join("\n");
}

export function createNonce({ address, purpose = "authenticate", ttlMs = TOKEN_TTL_MS } = {}) {
  if (!address) throw new Error("address is required");
  const claims = {
    v: 1,
    nonceId: crypto.randomBytes(16).toString("hex"),
    address: normalizeAddress(address),
    purpose: String(purpose).slice(0, 64),
    iat: Date.now(),
  };
  claims.exp = claims.iat + ttlMs;
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  const token = `${payload}.${mac(payload)}`;
  const message = buildMessage(claims);
  return {
    token, message, nonce: message, nonceId: claims.nonceId,
    issuedAt: claims.iat, expiresAt: claims.exp,
  };
}

export function verifyNonceToken(token, { address, purpose } = {}) {
  cleanupUsed();
  if (typeof token !== "string") return { ok: false, error: "Missing nonce token" };
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, error: "Malformed nonce token" };
  }
  const [payload, signature] = parts;
  const expected = Buffer.from(mac(payload), "utf8");
  const received = Buffer.from(signature, "utf8");
  if (received.length !== expected.length || !crypto.timingSafeEqual(received, expected)) {
    return { ok: false, error: "Invalid nonce token" };
  }
  let claims;
  try {
    claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return { ok: false, error: "Malformed nonce token" };
  }
  if (claims?.v !== 1 || typeof claims.nonceId !== "string" ||
      typeof claims.address !== "string" || typeof claims.purpose !== "string" ||
      typeof claims.iat !== "number" || typeof claims.exp !== "number") {
    return { ok: false, error: "Invalid nonce claims" };
  }
  if (Date.now() > claims.exp) return { ok: false, error: "Nonce expired" };
  if (purpose && claims.purpose !== purpose) return { ok: false, error: "Nonce purpose mismatch" };
  if (address) {
    try {
      if (claims.address !== normalizeAddress(address)) {
        return { ok: false, error: "Nonce address mismatch" };
      }
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }
  return { ok: true, claims, message: buildMessage(claims) };
}

export function verifySignedMessage({ message, signature, expectedAddress }) {
  if (!message || !signature || !expectedAddress) {
    return { ok: false, error: "Missing message, signature or expectedAddress" };
  }
  try {
    const recovered = ethers.verifyMessage(message, signature);
    if (normalizeAddress(recovered) !== normalizeAddress(expectedAddress)) {
      return { ok: false, error: "Signature does not match expectedAddress" };
    }
    return { ok: true, address: recovered };
  } catch {
    return { ok: false, error: "Invalid signature" };
  }
}

function consumeNonce(nonceId, exp) {
  cleanupUsed();
  if (usedNonces.has(nonceId)) return false;
  usedNonces.set(nonceId, exp);
  return true;
}

/** One-shot verification of a signed request body. */
export function verifySignedRequest(body, purpose, addressField) {
  const auth = verifyNonceToken(body?.authToken, {
    address: body?.[addressField],
    purpose,
  });
  if (!auth.ok) return auth;
  if (body.message !== auth.message) {
    return { ok: false, error: "Message does not match nonce token" };
  }
  const sig = verifySignedMessage({
    message: body.message,
    signature: body.signature,
    expectedAddress: body[addressField],
  });
  if (!sig.ok) return sig;
  if (!consumeNonce(auth.claims.nonceId, auth.claims.exp)) {
    return { ok: false, error: "Nonce already used" };
  }
  return { ok: true, address: sig.address, claims: auth.claims };
}
