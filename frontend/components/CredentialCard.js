/**
 * VeriChain CredentialCard — a paper-document presentation.
 */

import { useState } from "react";
import {
  formatAddress, getAddressExplorerUrl, generateQRCode, checkSoulbound,
  CHAIN_ID, CONTRACT_ADDRESS,
} from "../utils/contract";
import { downloadCertificatePDF } from "../utils/generateCertificatePDF";
import Icon from "./Icon";

export default function CredentialCard({ credential, expanded = false }) {
  const [showDetails, setShowDetails] = useState(expanded);
  const [qrCode, setQrCode] = useState(null);
  const [loadingQR, setLoadingQR] = useState(false);
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const [soulbound, setSoulbound] = useState(null);
  const [checkingSoulbound, setCheckingSoulbound] = useState(false);

  const { tokenId, isValid, issuer, holder, issuedAtDate, tokenURI, isRevoked, isInstitutionAuthorized, metadata } = credential;

  const getAttributeValue = (traitType) => {
    if (!metadata?.attributes) return null;
    return metadata.attributes.find((a) => a.trait_type === traitType)?.value;
  };

  const credentialName = metadata?.name || `Credential #${tokenId}`;
  const credentialType = getAttributeValue("Credential Type") || "Credential";
  const institution = getAttributeValue("Issuing Institution") || formatAddress(issuer);
  const recipientName = getAttributeValue("Recipient Name");
  const issueDate = getAttributeValue("Issue Date") || issuedAtDate?.toLocaleDateString();
  const expirationDate = getAttributeValue("Expiration Date");

  const handleGenerateQR = async () => {
    setLoadingQR(true);
    try {
      const result = await generateQRCode(tokenId, CONTRACT_ADDRESS, CHAIN_ID);
      if (result.success) setQrCode(result.qrCode);
    } catch (err) {
      console.error("QR generation error:", err);
    } finally {
      setLoadingQR(false);
    }
  };

  const handleDownloadPDF = async () => {
    setDownloadingPDF(true);
    try {
      await downloadCertificatePDF({
        tokenId,
        title: credentialName,
        description: metadata?.description || "",
        institution,
        recipient: holder,
        recipientName,
        issueDate,
        contractAddress: CONTRACT_ADDRESS,
      });
    } catch (err) {
      console.error("PDF download error:", err);
    } finally {
      setDownloadingPDF(false);
    }
  };

  const handleSoulboundCheck = async () => {
    setCheckingSoulbound(true);
    setSoulbound(null);
    try {
      setSoulbound(await checkSoulbound(tokenId, CONTRACT_ADDRESS, CHAIN_ID));
    } catch (err) {
      setSoulbound({ soulbound: null, error: err.message });
    } finally {
      setCheckingSoulbound(false);
    }
  };

  return (
    <div className="credential-card">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 px-6 md:px-8 py-6 border-b border-ink/10">
        <div className="flex items-start gap-4 min-w-0">
          <span className="w-10 h-10 flex-shrink-0 flex items-center justify-center border border-brass/50 text-brass-dark serif text-lg">V</span>
          <div className="min-w-0">
            <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Token № {tokenId}</p>
            <h3 className="serif text-2xl md:text-3xl leading-tight mt-1">{credentialName}</h3>
          </div>
        </div>
        <span className={`credential-badge flex-shrink-0 ${isRevoked ? "revoked" : !isValid ? "expired" : ""}`}>
          <Icon name={isRevoked ? "close" : isValid ? "check" : "clock"} size={11} strokeWidth={2.6} />
          {isRevoked ? "Revoked" : isValid ? "Valid" : "Invalid"}
        </span>
      </div>

      {/* Body */}
      <div className="px-6 md:px-8 py-7">
        <div className="grid grid-cols-2 gap-6 mb-7">
          <div>
            <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Credential type</p>
            <p className="serif text-xl mt-2">{credentialType}</p>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Issued</p>
            <p className="serif text-xl mt-2">{issueDate || "Unknown"}</p>
          </div>
        </div>

        <div className="hairline mb-7" />

        <div className="mb-6">
          <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Issuing institution</p>
          <div className="flex items-center flex-wrap gap-3 mt-2">
            <span className="chip chip-emerald !text-xs !tracking-normal !normal-case"><Icon name="building" size={13} /> {institution}</span>
            {!isInstitutionAuthorized && !isRevoked && (
              <span className="text-[10px] border border-brass/40 px-2 py-1 text-brass-dark">Issuer no longer authorized</span>
            )}
          </div>
        </div>

        <div className="mb-7">
          <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Credential holder</p>
          <div className="flex items-center flex-wrap gap-3 mt-2">
            {recipientName && <span className="serif text-xl">{recipientName}</span>}
            <a
              href={getAddressExplorerUrl(holder, CHAIN_ID) || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="mono text-xs border-b border-brass/50 pb-0.5 text-brass-dark hover:text-ink transition-normal inline-flex items-center gap-1"
            >
              {formatAddress(holder)} <Icon name="external" size={11} />
            </a>
          </div>
        </div>

        <button onClick={() => setShowDetails(!showDetails)} className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] border-b border-ink/30 pb-1 hover:border-brass transition-normal">
          {showDetails ? "Hide details" : "Show details"}
          <Icon name="chevronDown" size={14} className={`transition-transform ${showDetails ? "rotate-180" : ""}`} />
        </button>

        {showDetails && (
          <div className="mt-7 pt-7 border-t border-ink/15 space-y-5 animate-fade-in">
            <div>
              <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Issuer address</p>
              <a href={getAddressExplorerUrl(issuer, CHAIN_ID) || "#"} target="_blank" rel="noopener noreferrer" className="mono text-xs mt-2 block break-all border-b border-brass/40 pb-0.5 text-brass-dark inline-flex items-center gap-1">
                {issuer} <Icon name="external" size={11} className="flex-shrink-0" />
              </a>
            </div>
            <div>
              <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Metadata URI</p>
              <p className="mono text-[11px] mt-2 break-all" style={{ color: "var(--text-secondary)" }}>{tokenURI}</p>
            </div>
            {expirationDate && (
              <div>
                <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Expires</p>
                <p className="serif text-lg mt-1">{new Date(expirationDate).toLocaleDateString()}</p>
              </div>
            )}
            {metadata?.description && (
              <div>
                <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Description</p>
                <p className="text-sm mt-2 leading-relaxed" style={{ color: "var(--text-secondary)" }}>{metadata.description}</p>
              </div>
            )}
            {metadata?.attributes && (
              <div>
                <p className="text-[9px] uppercase tracking-[0.2em] mb-3" style={{ color: "var(--text-tertiary)" }}>All attributes</p>
                <div className="flex flex-wrap gap-2">
                  {metadata.attributes.map((attr, idx) => (
                    <span key={idx} className="px-2.5 py-1 border border-ink/10 text-[11px] bg-paper-2/50" style={{ color: "var(--text-secondary)" }}>
                      {attr.trait_type}: <span className="text-ink">{String(attr.value)}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="hairline !my-6" />
            <div className="flex flex-wrap gap-3">
              <button onClick={handleGenerateQR} disabled={loadingQR} className="btn-secondary !py-2.5 !px-4 !text-xs">
                <Icon name="qr" size={14} /> {loadingQR ? "Generating..." : qrCode ? "Regenerate QR" : "Generate QR"}
              </button>
              <button onClick={handleDownloadPDF} disabled={downloadingPDF} className="btn-primary !py-2.5 !px-4 !text-xs">
                <Icon name="download" size={14} /> {downloadingPDF ? "Generating..." : "Download PDF"}
              </button>
              <button onClick={handleSoulboundCheck} disabled={checkingSoulbound} className="btn-secondary !py-2.5 !px-4 !text-xs">
                <Icon name="lock" size={14} /> {checkingSoulbound ? "Checking..." : "Prove soulbound"}
              </button>
            </div>
            {soulbound && (
              <div
                className="text-xs p-3 border"
                style={{
                  borderColor: soulbound.soulbound ? "rgba(63,107,85,.35)" : "rgba(163,78,72,.35)",
                  color: soulbound.soulbound ? "var(--success)" : "var(--error)",
                }}
              >
                {soulbound.soulbound
                  ? `Confirmed on-chain: transfer reverted (${soulbound.reason}). This credential cannot be transferred.`
                  : soulbound.error || soulbound.message}
              </div>
            )}
            {qrCode && (
              <div className="border border-ink/15 bg-white inline-block p-4">
                <img src={qrCode} alt="Verification QR Code" className="w-44 h-44" />
                <p className="text-[10px] uppercase tracking-[0.16em] text-center mt-3" style={{ color: "var(--text-tertiary)" }}>Scan to verify</p>
              </div>
            )}
          </div>
        )}
      </div>

      {isRevoked && (
        <div className="px-6 md:px-8 py-4 flex items-center gap-2.5 border-t border-error/20" style={{ background: "var(--error-subtle)" }}>
          <Icon name="close" size={15} style={{ color: "var(--error)" }} />
          <p className="text-xs font-medium" style={{ color: "var(--error)" }}>This credential has been revoked and is no longer valid.</p>
        </div>
      )}
    </div>
  );
}
