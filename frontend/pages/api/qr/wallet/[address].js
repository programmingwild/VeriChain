/**
 * Wallet QR Code Generation API Route
 * GET /api/qr/wallet/[address]
 */

import QRCode from "qrcode";
import { ethers } from "ethers";
import { rateLimit, rejectRateLimited } from "../../../../utils/rateLimit";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }
  const limit = rateLimit(req, { name: "qr-wallet", max: 30, windowMs: 60_000 });
  if (!limit.ok) return rejectRateLimited(res, limit);

  try {
    const { address, contractAddress, chainId } = req.query;

    if (!address || !ethers.isAddress(address)) {
      return res.status(400).json({
        success: false,
        error: "Invalid wallet address",
      });
    }
    if (contractAddress && !ethers.isAddress(contractAddress)) {
      return res.status(400).json({
        success: false,
        error: "Invalid contract address",
      });
    }

    // Get the base URL from environment or request headers
    const host = req.headers.host || "localhost:3000";
    const forwarded = req.headers["x-forwarded-proto"];
    const isLocal = /^(localhost|127\.0\.0\.1)(:|$)/.test(host);
    const protocol = forwarded || (isLocal ? "http" : process.env.NODE_ENV === "production" ? "https" : "http");
    const baseUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || `${protocol}://${host}`;

    // Create verification URL
    let verificationUrl = `${baseUrl}/verify?wallet=${address}`;
    if (contractAddress) verificationUrl += `&contract=${contractAddress}`;
    if (chainId) verificationUrl += `&chain=${chainId}`;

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
    console.error("Wallet QR generation error:", error);
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
}
