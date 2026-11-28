/**
 * Process-local metadata store for development only.
 * Never used in production; content is content-addressed so a fake CID
 * can never resolve to invented metadata.
 */
import crypto from "crypto";

const TTL_MS = 24 * 60 * 60 * 1000;
const store = new Map();

function cleanup() {
  const now = Date.now();
  for (const [cid, entry] of store) if (entry.exp <= now) store.delete(cid);
}

export function putLocalMetadata(metadata) {
  cleanup();
  const digest = crypto.createHash("sha256").update(JSON.stringify(metadata)).digest("hex").slice(0, 32);
  const cid = `QmLocal${digest}`;
  store.set(cid, { metadata, exp: Date.now() + TTL_MS });
  return cid;
}

export function getLocalMetadata(cid) {
  cleanup();
  return store.get(cid)?.metadata || null;
}
