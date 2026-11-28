/**
 * QR Code Generation API Route
 * POST /api/qr/generate
 */

import QRCode from "qrcode";
import { ethers } from "ethers";
import { rateLimit, rejectRateLimited } from "../../../utils/rateLimit";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  const limit = rateLimit(req, { name: "qr-generate", max: 30, windowMs: 60_000 });
  if (!limit.ok) return rejectRateLimited(res, limit);

  try {
    const { tokenId, contractAddress, chainId } = req.body;

    if (tokenId === undefined || tokenId === "" || !contractAddress) {
      return res.status(400).json({
        success: false,
        error: "Missing required fields: tokenId, contractAddress",
      });
    }
    if (!/^\d+$/.test(String(tokenId))) {
      return res.status(400).json({ success: false, error: "Invalid token ID" });
    }
    if (!ethers.isAddress(contractAddress)) {
      return res.status(400).json({ success: false, error: "Invalid contract address" });
    }

    // Get the base URL from environment or request headers
    const host = req.headers.host || "localhost:3000";
    const forwarded = req.headers["x-forwarded-proto"];
    const isLocal = /^(localhost|127\.0\.0\.1)(:|$)/.test(host);
    const protocol = forwarded || (isLocal ? "http" : process.env.NODE_ENV === "production" ? "https" : "http");
    const baseUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || `${protocol}://${host}`;

    // A QR must carry the exact contract and chain it was issued on —
    // otherwise the verification page can silently query the wrong chain.
    const params = new URLSearchParams({
      autoDownload: "true",
      contract: contractAddress,
    });
    if (chainId !== undefined && chainId !== null && chainId !== "") {
      params.set("chain", String(chainId));
    }
    const verificationUrl = `${baseUrl}/verify/${tokenId}?${params.toString()}`;

    // Generate QR code as data URL
    const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
      width: 300,
      margin: 2,
      color: {
        dark: "#17150f",
        light: "#f5f2ec",
      },
    });

    return res.json({
      success: true,
      qrCode: qrDataUrl,
      verificationUrl,
    });
  } catch (error) {
    console.error("QR generation error:", error);
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}
