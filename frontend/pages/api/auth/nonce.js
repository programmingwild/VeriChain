/**
 * Nonce API Route
 * GET /api/auth/nonce?address=0x...&purpose=authenticate
 */

import { ethers } from "ethers";
import { createNonce } from "../../../utils/serverAuth";
import { rateLimit, rejectRateLimited } from "../../../utils/rateLimit";

export default function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const limit = rateLimit(req, { name: "nonce", max: 30, windowMs: 60_000 });
  if (!limit.ok) return rejectRateLimited(res, limit);
  res.setHeader("Cache-Control", "no-store");

  const { address, purpose } = req.query;
  if (typeof address !== "string" || !ethers.isAddress(address)) {
    return res.status(400).json({ success: false, error: "A valid address query parameter is required" });
  }
  try {
    const p = typeof purpose === "string" && purpose ? purpose.slice(0, 64) : "authenticate";
    const nonce = createNonce({ address, purpose: p });
    return res.json({
      success: true,
      nonce: nonce.message,
      message: nonce.message,
      authToken: nonce.token,
      nonceId: nonce.nonceId,
      issuedAt: nonce.issuedAt,
      expiresAt: nonce.expiresAt,
    });
  } catch (err) {
    return res.status(503).json({ success: false, error: err.message });
  }
}
