/**
 * IPFS Metadata Upload API Route
 * POST /api/ipfs/metadata
 * Requires a single-use, address-bound signature from the issuing institution.
 */

import { createCredentialMetadata, uploadMetadataToIPFS } from "../../../utils/ipfs";
import { verifySignedRequest } from "../../../utils/serverAuth";
import { putLocalMetadata } from "../../../utils/localIpfsStore";
import { rateLimit, rejectRateLimited } from "../../../utils/rateLimit";

const DEMO_UPLOAD =
  process.env.ALLOW_UNAUTHENTICATED_IPFS_UPLOAD === "true" && process.env.NODE_ENV !== "production";
const LOCAL_FALLBACK =
  process.env.NODE_ENV !== "production" && process.env.ALLOW_LOCAL_IPFS_FALLBACK !== "false";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const limit = rateLimit(req, { name: "ipfs-upload", max: 10, windowMs: 60_000 });
  if (!limit.ok) return rejectRateLimited(res, limit);

  try {
    const {
      name, description, image, credentialType, issuingInstitution,
      institutionWallet, recipientWallet, recipientName, issueDate,
      expirationDate, additionalData,
    } = req.body;

    if (!name || !credentialType || !issuingInstitution || !recipientWallet) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields: name, credentialType, issuingInstitution, recipientWallet",
      });
    }
    if (additionalData !== undefined &&
        (typeof additionalData !== "object" || additionalData === null ||
         Array.isArray(additionalData) || JSON.stringify(additionalData).length > 4096)) {
      return res.status(400).json({ success: false, error: "Invalid additionalData" });
    }

    if (!DEMO_UPLOAD) {
      const auth = verifySignedRequest(req.body, "ipfs-upload", "institutionWallet");
      if (!auth.ok) return res.status(401).json({ success: false, error: auth.error });
    }

    const metadata = createCredentialMetadata({
      name: String(name).slice(0, 200),
      description: description ? String(description).slice(0, 2000)
        : `${credentialType} issued by ${issuingInstitution}`,
      image: image || "",
      credentialType,
      issuingInstitution,
      institutionWallet: institutionWallet || "",
      recipientWallet,
      recipientName,
      issueDate,
      expirationDate,
      additionalData,
    });

    const result = await uploadMetadataToIPFS(metadata);
    if (result.success) {
      return res.json({
        success: true,
        ipfsUri: result.ipfsUri,
        ipfsHash: result.ipfsHash,
        gatewayUrl: result.gatewayUrl,
        metadata,
      });
    }

    // A failed upload must never produce a fake CID: that would let a token
    // mint with metadata invented at verification time.
    if (LOCAL_FALLBACK) {
      const localHash = putLocalMetadata(metadata);
      return res.json({
        success: true,
        ipfsUri: `ipfs://${localHash}`,
        ipfsHash: localHash,
        gatewayUrl: `/api/ipfs/${localHash}`,
        metadata,
        storage: "local",
        _note: "In-process development fallback; not pinned to IPFS.",
      });
    }
    return res.status(503).json({
      success: false,
      error: `IPFS upload unavailable: ${result.error || "Pinata not configured"}`,
    });
  } catch (error) {
    console.error("Metadata upload error:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
}
