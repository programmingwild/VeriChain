/**
 * Health Check API Route
 * GET /api/health
 */

import { validatePinataConfig } from "../../utils/ipfs";
import { rateLimit, rejectRateLimited } from "../../utils/rateLimit";

let cached = { ok: false, at: 0 };
const CACHE_MS = 60_000;

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const limit = rateLimit(req, { name: "health", max: 10, windowMs: 60_000 });
  if (!limit.ok) return rejectRateLimited(res, limit);

  try {
    if (Date.now() - cached.at > CACHE_MS) {
      cached = { ok: await validatePinataConfig(), at: Date.now() };
    }
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      services: { ipfs: cached.ok ? "connected" : "disconnected" },
    });
  } catch (error) {
    res.status(500).json({ status: "error", error: error.message });
  }
}
