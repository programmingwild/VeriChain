/**
 * IPFS Metadata Upload API Route
 * POST /api/ipfs/metadata
 * Requires a single-use, address-bound signature from the issuing institution.
 */

import { ethers } from "ethers";
import { createCredentialMetadata, uploadMetadataToIPFS } from "../../../utils/ipfs";
import { checkInstitutionStatus } from "../../../utils/contract";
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
    if (!ethers.isAddress(recipientWallet)) {
      return res.status(400).json({ success: false, error: "Invalid recipientWallet" });
    }
    if (institutionWallet && !ethers.isAddress(institutionWallet)) {
      return res.status(400).json({ success: false, error: "Invalid institutionWallet" });
    }
    for (const value of [issueDate, expirationDate]) {
      if (value && Number.isNaN(Date.parse(String(value)))) {
        return res.status(400).json({ success: false, error: "Invalid date field" });
      }
    }
    if (additionalData !== undefined &&
        (typeof additionalData !== "object" || additionalData === null ||
         Array.isArray(additionalData) || JSON.stringify(additionalData).length > 4096)) {
      return res.status(400).json({ success: false, error: "Invalid additionalData" });
    }

    if (!DEMO_UPLOAD) {
      const auth = verifySignedRequest(req.body, "ipfs-upload", "institutionWallet");
      if (!auth.ok) return res.status(401).json({ success: false, error: auth.error });

      // Control of a wallet is not the same as authority to issue. In
      // production, confirm the signer is an authorized institution on-chain.
      if (process.env.NODE_ENV === "production") {
        const status = await checkInstitutionStatus(auth.claims.address);
        if (!status.success || (!status.isAuthorized && !status.isOwner)) {
          return res.status(403).json({
            success: false,
            error: "Signer is not an authorized institution",
          });
        }
      }
    }

    const text = (value, max) => (value == null ? "" : String(value).slice(0, max));
    const metadata = createCredentialMetadata({
      name: text(name, 200),
      description: description ? text(description, 2000)
        : `${text(credentialType, 80)} issued by ${text(issuingInstitution, 160)}`,
      image: text(image, 500),
      credentialType: text(credentialType, 80),
      issuingInstitution: text(issuingInstitution, 160),
      institutionWallet: institutionWallet || "",
      recipientWallet,
      recipientName: text(recipientName, 160),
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
