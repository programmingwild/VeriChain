/**
 * VeriChain Verify — editorial verification desk.
 */

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import {
  verifyCredential, getCredentialsByWallet, fetchMetadata, formatAddress,
  getNetworkConfig, CONTRACT_ADDRESS, CHAIN_ID,
} from "../utils/contract";
import Header from "../components/Header";
import CredentialCard from "../components/CredentialCard";
import Brand from "../components/Brand";
import Icon from "../components/Icon";

export default function VerifyPage() {
  const router = useRouter();
  const [searchType, setSearchType] = useState("wallet");
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);
  const [contractAddress, setContractAddress] = useState(CONTRACT_ADDRESS);
  const isProcessingRef = useRef(false);

  useEffect(() => {
    const { tokenId, wallet, contract } = router.query;
    if (contract) setContractAddress(contract);
    if (tokenId) {
      setSearchType("tokenId");
      setSearchInput(tokenId);
      handleSearch(null, "tokenId", tokenId, contract || CONTRACT_ADDRESS);
    } else if (wallet) {
      setSearchType("wallet");
      setSearchInput(wallet);
      handleSearch(null, "wallet", wallet, contract || CONTRACT_ADDRESS);
    }
  }, [router.query]);

  const handleSearch = async (e, type = searchType, input = searchInput, contract = contractAddress) => {
    if (e) e.preventDefault();
    if (isProcessingRef.current || loading) return;
    if (!input.trim()) { setError("Please enter a wallet address or token ID"); return; }
    if (!contract) { setError("Contract address not configured. Please set NEXT_PUBLIC_CONTRACT_ADDRESS."); return; }

    isProcessingRef.current = true;
    setLoading(true);
    setError("");
    setResults(null);

    try {
      if (type === "wallet") {
        if (!/^0x[a-fA-F0-9]{40}$/.test(input)) throw new Error("Invalid wallet address format");
        const result = await getCredentialsByWallet(input, contract, CHAIN_ID);
        if (!result.success) throw new Error(result.error);
        const credentialsWithMetadata = await Promise.all(
          result.credentials.map(async (cred) => {
            const metadataResult = await fetchMetadata(cred.tokenURI);
            return { ...cred, metadata: metadataResult.success ? metadataResult.metadata : null };
          })
        );
        setResults({ type: "wallet", wallet: input, credentials: credentialsWithMetadata, count: credentialsWithMetadata.length });
      } else {
        const tokenId = parseInt(input);
        if (isNaN(tokenId) || tokenId < 0) throw new Error("Invalid token ID");
        const result = await verifyCredential(tokenId, contract, CHAIN_ID);
        if (!result.success) throw new Error(result.error);
        const metadataResult = await fetchMetadata(result.tokenURI);
        setResults({ type: "tokenId", credential: { ...result, metadata: metadataResult.success ? metadataResult.metadata : null } });
      }
    } catch (err) {
      console.error("Search error:", err);
      setError(err.message || "Failed to verify credential");
    } finally {
      setLoading(false);
      isProcessingRef.current = false;
    }
  };

  const network = getNetworkConfig(CHAIN_ID);

  return (
    <>
      <Head>
        <title>Verify Credentials — VeriChain</title>
        <meta name="description" content="Verify blockchain credentials instantly, without intermediaries." />
      </Head>

      <div className="animated-bg min-h-screen">
        <Header />

        <main className="relative z-10 max-w-5xl mx-auto px-6 py-14 md:py-20">
          <div className="text-center mb-14 animate-fade-in-down">
            <span className="eyebrow mb-7 justify-center">Verification desk</span>
            <h1 className="display text-5xl md:text-6xl leading-none">
              Verify any credential <span className="serif-italic">on-chain.</span>
            </h1>
            <p className="mt-7 max-w-2xl mx-auto text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              Enter a wallet address or token ID. VeriChain reads directly from the blockchain — no issuer calls, no databases, no intermediaries.
            </p>
          </div>

          {/* Search */}
          <div className="bg-card border border-ink/15 p-7 md:p-10 mb-14 animate-fade-in-up" style={{ boxShadow: "var(--shadow-md)" }}>
            <div className="flex justify-center gap-9 mb-9 border-b border-ink/10">
              {[
                { id: "wallet", label: "Wallet address" },
                { id: "tokenId", label: "Token ID" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => { setSearchType(tab.id); setError(""); }}
                  className={`pb-4 text-[10px] uppercase tracking-[0.18em] border-b-2 -mb-px transition-normal ${searchType === tab.id ? "border-brass text-ink" : "border-transparent"}`}
                  style={searchType === tab.id ? {} : { color: "var(--text-tertiary)" }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSearch} className="space-y-5">
              <div>
                <label className="form-label">{searchType === "wallet" ? "Wallet address" : "Token ID"}</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-brass-dark">
                    <Icon name={searchType === "wallet" ? "wallet" : "file"} size={17} />
                  </span>
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder={searchType === "wallet" ? "0x..." : "Enter token ID (e.g. 0, 1, 2...)"}
                    className="glass-input mono !pl-12 !py-4"
                  />
                </div>
              </div>

              <details className="text-sm">
                <summary className="cursor-pointer text-[10px] uppercase tracking-[0.16em] flex items-center gap-2 transition-normal hover:text-brass-dark" style={{ color: "var(--text-tertiary)" }}>
                  <Icon name="settings" size={13} /> Advanced: contract address
                </summary>
                <input type="text" value={contractAddress} onChange={(e) => setContractAddress(e.target.value)} placeholder="Contract address (optional)" className="glass-input mono mt-3 text-xs" />
              </details>

              {error && (
                <div className="alert alert-error animate-shake"><Icon name="close" size={15} className="flex-shrink-0 mt-0.5" /><span>{error}</span></div>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full !py-4">
                {loading ? <><span className="spinner" /> Verifying on-chain...</> : <><Icon name="shieldCheck" size={17} /> Verify credential</>}
              </button>
            </form>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <span className="chip chip-emerald"><span className="w-1 h-1 bg-current rotate-45 animate-pulse-slow" /> {network?.name || "Shardeum"} · Chain {CHAIN_ID}</span>
              <span className="chip"><Icon name="lock" size={10} /> Read-only verification</span>
            </div>
          </div>

          {/* Results */}
          {results && (
            <div className="space-y-5 animate-fade-in-up">
              {results.type === "wallet" ? (
                <>
                  <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/15 pb-5">
                    <div>
                      <p className="text-[9px] uppercase tracking-[0.2em] mb-2" style={{ color: "var(--text-tertiary)" }}>Verification results</p>
                      <h2 className="serif text-3xl mono">{formatAddress(results.wallet)}</h2>
                    </div>
                    <span className="chip"><Icon name="layers" size={12} /> {results.count} credential{results.count !== 1 ? "s" : ""}</span>
                  </div>
                  {results.count === 0 ? (
                    <div className="border border-ink/15 bg-card p-12 text-center">
                      <span className="icon-box mx-auto mb-5"><Icon name="inbox" size={24} /></span>
                      <p className="serif text-2xl mb-2">No credentials found</p>
                      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>This wallet does not hold any VeriChain credentials yet.</p>
                    </div>
                  ) : (
                    <div className="grid gap-5">
                      {results.credentials.map((cred) => <CredentialCard key={cred.tokenId} credential={cred} />)}
                    </div>
                  )}
                </>
              ) : (
                <CredentialCard credential={results.credential} expanded />
              )}
            </div>
          )}

          {/* How it works */}
          {!results && (
            <div className="mt-20 animate-fade-in-up">
              <div className="text-center mb-12">
                <span className="eyebrow mb-5 justify-center">How it works</span>
                <h2 className="display text-4xl">Three steps. Complete certainty.</h2>
              </div>
              <div className="grid md:grid-cols-3 gap-10">
                {[
                  { icon: "search", title: "Enter credentials", text: "Provide a wallet address or a token ID to look up the credential.", numeral: "I" },
                  { icon: "network", title: "Read the chain", text: "Validity, issuer authority and revocation status come straight from the contract.", numeral: "II" },
                  { icon: "checkCircle", title: "Get an answer", text: "See the full credential, its metadata and a definitive valid or revoked result.", numeral: "III" },
                ].map((item) => (
                  <div key={item.title} className="border-t border-ink pt-5">
                    <div className="flex items-baseline justify-between mb-8">
                      <span className="serif text-3xl text-brass">{item.numeral}</span>
                      <Icon name={item.icon} size={18} className="text-brass-dark" />
                    </div>
                    <h3 className="serif text-2xl mb-3">{item.title}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>{item.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>

        <footer className="relative z-10 mt-12 border-t border-ink/15">
          <div className="max-w-5xl mx-auto px-6 py-9 flex flex-wrap items-center justify-between gap-5">
            <Brand size="sm" />
            <p className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              Blockchain is the source of truth. · <Link href="/login" className="border-b border-brass pb-0.5 text-brass-dark">Open app</Link>
            </p>
          </div>
        </footer>
      </div>
    </>
  );
}
