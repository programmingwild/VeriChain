/**
 * IPFS Fetch API Route
 * GET /api/ipfs/[cid]
 */

import { fetchFromIPFS } from "../../../utils/ipfs";
import { getLocalMetadata } from "../../../utils/localIpfsStore";
import { rateLimit, rejectRateLimited } from "../../../utils/rateLimit";

const ipfsCache = new Map();
const CACHE_TTL = 60000;
const MAX_CACHE = 500;
const CID_RE = /^(Qm[1-9A-HJ-NP-Za-km-z]{44}|bafy[a-z2-7]{55,100})$/;

function pruneCache() {
  const now = Date.now();
  for (const [key, value] of ipfsCache) if (now - value.timestamp >= CACHE_TTL) ipfsCache.delete(key);
  while (ipfsCache.size > MAX_CACHE) ipfsCache.delete(ipfsCache.keys().next().value);
}

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const limit = rateLimit(req, { name: "ipfs-fetch", max: 60, windowMs: 60_000 });
  if (!limit.ok) return rejectRateLimited(res, limit);

  try {
    const { cid } = req.query;
    if (typeof cid !== "string" || !cid) {
      return res.status(400).json({ success: false, error: "CID is required" });
    }

    // Real in-process dev store — no invented payload.
    const local = getLocalMetadata(cid);
    if (local) return res.json({ success: true, data: local, storage: "local" });
    if (cid.startsWith("QmLocal")) {
      return res.status(404).json({ success: false, error: "Local content not found on this instance" });
    }
    if (!CID_RE.test(cid)) {
      return res.status(400).json({ success: false, error: "Invalid IPFS CID" });
    }

    pruneCache();
    const cached = ipfsCache.get(cid);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return res.json({ success: true, data: cached.data, cached: true });
    }

    const result = await fetchFromIPFS(cid);
    if (result.success) {
      ipfsCache.set(cid, { data: result.data, timestamp: Date.now() });
      return res.json({ success: true, data: result.data });
    }
    return res.status(404).json({ success: false, error: result.error || "Content not found" });
  } catch (error) {
    console.error("IPFS fetch error:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
}
