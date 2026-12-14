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
    if (!/^\d{1,20}$/.test(String(tokenId))) {
      return res.status(400).json({ success: false, error: "Invalid token ID" });
    }
    if (!ethers.isAddress(contractAddress)) {
      return res.status(400).json({ success: false, error: "Invalid contract address" });
    }
    if (chainId !== undefined && chainId !== null && chainId !== "" &&
        !/^\d{1,6}$/.test(String(chainId))) {
      return res.status(400).json({ success: false, error: "Invalid chain ID" });
    }

    // Never derive a verification URL from a client-supplied Host header.
    const baseUrl = (process.env.NEXT_PUBLIC_FRONTEND_URL
      || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"))
      .replace(/\/$/, "");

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
