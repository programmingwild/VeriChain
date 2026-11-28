/**
 * Signature Verification API Route
 * POST /api/verify-signature
 * Verifies a single-use, expiring, address-bound nonce signature.
 */

import { verifySignedRequest } from "../../utils/serverAuth";
import { rateLimit, rejectRateLimited } from "../../utils/rateLimit";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const limit = rateLimit(req, { name: "verify-signature", max: 20, windowMs: 60_000 });
  if (!limit.ok) return rejectRateLimited(res, limit);

  try {
    const { message, signature, expectedAddress } = req.body;
    if (!message || !signature || !expectedAddress) {
      return res.status(400).json({
        success: false, isValid: false,
        error: "Missing required fields: message, signature, expectedAddress",
      });
    }
    const auth = verifySignedRequest(req.body, "authenticate", "expectedAddress");
    if (!auth.ok) {
      return res.status(401).json({ success: false, isValid: false, error: auth.error });
    }
    return res.json({
      success: true, isValid: true,
      recoveredAddress: auth.address, expectedAddress,
    });
  } catch (error) {
    return res.status(401).json({ success: false, isValid: false, error: "Invalid signature" });
  }
}
