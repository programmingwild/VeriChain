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

    if (chainId && !/^\d{1,6}$/.test(String(chainId))) {
      return res.status(400).json({ success: false, error: "Invalid chain ID" });
    }

    // Never derive a verification URL from a client-supplied Host header.
    const baseUrl = (process.env.NEXT_PUBLIC_FRONTEND_URL
      || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000"))
      .replace(/\/$/, "");

    // Create verification URL
    const params = new URLSearchParams({ wallet: address });
    if (contractAddress) params.set("contract", contractAddress);
    if (chainId) params.set("chain", String(chainId));
    const verificationUrl = `${baseUrl}/verify?${params.toString()}`;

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
