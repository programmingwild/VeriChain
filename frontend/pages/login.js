/**
 * VeriChain Login — editorial split-screen with role selection and demo mode.
 */

import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import { useAuth, ROLES } from "../context/AuthContext";
import { checkInstitutionStatus, CONTRACT_ADDRESS, CHAIN_ID } from "../utils/contract";
import Brand from "../components/Brand";
import Icon from "../components/Icon";

export default function LoginPage() {
  const router = useRouter();
  const {
    login, isAuthenticated, loading: authLoading, error: authError, user, logout,
    demoMode, toggleDemoMode, demoLogin,
  } = useAuth();

  const [selectedRole, setSelectedRole] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);
  const [walletStatus, setWalletStatus] = useState(null);
  const [checkingWallet, setCheckingWallet] = useState(false);
  const [showDemoInfo, setShowDemoInfo] = useState(false);

  useEffect(() => setMounted(true), []);

  const checkWalletPermissions = async () => {
    if (demoMode) return;
    if (!window.ethereum) return;
    try {
      setCheckingWallet(true);
      const accounts = await window.ethereum.request({ method: "eth_accounts" });
      if (accounts.length > 0) {
        const address = accounts[0];
        const status = await checkInstitutionStatus(address, CONTRACT_ADDRESS, CHAIN_ID);
        if (status.success) {
          setWalletStatus({ address, isOwner: status.isOwner, isInstitution: status.isAuthorized });
          if (status.isOwner) setSelectedRole(ROLES.ADMIN);
          else if (status.isAuthorized) setSelectedRole(ROLES.INSTITUTION);
          else setSelectedRole(ROLES.HOLDER);
        }
      }
    } catch (err) {
      console.error("Error checking wallet:", err);
    } finally {
      setCheckingWallet(false);
    }
  };

  useEffect(() => {
    if (demoMode) { setWalletStatus(null); return; }
    if (mounted && window.ethereum) {
      checkWalletPermissions();
      window.ethereum.on("accountsChanged", checkWalletPermissions);
      return () => window.ethereum.removeListener("accountsChanged", checkWalletPermissions);
    }
  }, [mounted, demoMode]);

  const getRedirectPath = (role) => {
    if (router.query.redirect) return router.query.redirect;
    if (role === ROLES.HOLDER) return "/holder";
    return "/dashboard";
  };

  const handleLogin = async () => {
    if (!selectedRole) { setError("Please select your role"); return; }
    setLoading(true);
    setError("");
    try {
      const authed = demoMode
        ? await demoLogin(selectedRole)
        // The selected role is UI intent only; authority is derived on-chain.
        : await login(null, rememberMe);
      router.push(getRedirectPath(authed?.role || selectedRole));
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    { id: ROLES.ADMIN, title: "Administrator", description: "Manage institutions and system settings", icon: "star", available: demoMode || walletStatus?.isOwner || false, reason: "Only the contract owner can access admin features" },
    { id: ROLES.INSTITUTION, title: "Institution", description: "Issue and manage credentials", icon: "building", available: demoMode || walletStatus?.isInstitution || walletStatus?.isOwner || false, reason: "Your wallet is not authorized. Contact the admin." },
    { id: ROLES.HOLDER, title: "Credential Holder", description: "View and share your credentials", icon: "graduation", available: true, reason: null },
  ];

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center animated-bg">
        <div className="glass-card p-10 rounded-lg text-center"><div className="loading-spinner mx-auto mb-4" /><p className="text-sm" style={{ color: "var(--text-secondary)" }}>Opening the archive...</p></div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Sign In — VeriChain</title>
        <meta name="description" content="Sign in to VeriChain to issue, hold and verify credentials." />
      </Head>

      <div className="min-h-screen animated-bg flex">
        {/* Editorial panel */}
        <aside className="relative hidden lg:flex lg:w-1/2 flex-col justify-between p-12 xl:p-16 border-r border-ink/10">
          <Brand size="sm" />
          <div className="max-w-md">
            <span className="eyebrow mb-7">The archive / Sign in</span>
            <h1 className="display text-5xl xl:text-6xl leading-[1.02]">
              Welcome<br />back to <span className="serif-italic">proof.</span>
            </h1>
            <p className="mt-7 text-sm leading-relaxed max-w-sm" style={{ color: "var(--text-secondary)" }}>
              Choose the role that describes you. Your wallet is your identity — nothing more to remember.
            </p>
            <div className="mt-12 space-y-0 max-w-sm">
              {[
                { icon: "shieldCheck", title: "On-chain by default", text: "Public truth, no intermediaries" },
                { icon: "lock", title: "Soulbound security", text: "Non-transferable, permanently bound" },
                { icon: "bolt", title: "Instant verification", text: "Proof in seconds, from anywhere" },
              ].map((item) => (
                <div key={item.title} className="flex items-center gap-4 py-4 border-t border-ink/15">
                  <Icon name={item.icon} size={19} className="text-brass-dark" />
                  <div>
                    <p className="serif text-lg leading-none">{item.title}</p>
                    <p className="text-[11px] mt-1.5" style={{ color: "var(--text-tertiary)" }}>{item.text}</p>
                  </div>
                </div>
              ))}
              <div className="border-t border-ink/15" />
            </div>
          </div>
          <p className="text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Shardeum · Inco FHE · IPFS</p>
        </aside>

        {/* Form panel */}
        <main className="relative z-10 w-full lg:w-1/2 flex items-center justify-center px-6 py-14 bg-card lg:border-l-0">
          <div className="w-full max-w-[430px] animate-fade-in-up">
            <div className="lg:hidden mb-10"><Brand size="md" /></div>

            {isAuthenticated && (
              <div className="mb-8 border border-brass/50 bg-brass/5 p-4">
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  You're signed in as <strong className="text-ink">{user?.displayName}</strong>.
                </p>
                <div className="flex flex-wrap gap-3 mt-3">
                  <Link
                    href={user?.role === ROLES.HOLDER ? "/holder" : "/dashboard"}
                    className="btn-primary !px-4 !py-2 !text-xs"
                  >
                    Continue <Icon name="arrowRight" size={14} />
                  </Link>
                  <button onClick={logout} className="btn-secondary !px-4 !py-2 !text-xs">
                    Sign out
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-baseline justify-between mb-3">
              <h2 className="display text-4xl">Choose your role</h2>
              <span className="text-[10px] uppercase tracking-[0.2em] text-brass-dark">01 / 01</span>
            </div>
            <p className="text-sm mb-9" style={{ color: "var(--text-secondary)" }}>
              {demoMode ? "Select any role to explore the full experience." : "Connect your wallet to continue."}
            </p>

            {demoMode && (
              <div className="mb-8 border border-brass/40 p-4 bg-brass/[.05]">
                <div className="flex items-center gap-2 mb-2">
                  <Icon name="sparkles" size={15} className="text-brass-dark" />
                  <span className="text-[10px] uppercase tracking-[0.18em] font-semibold text-brass-dark">Demo mode active</span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  All features unlocked — no wallet required. Blockchain and encryption are simulated.
                </p>
              </div>
            )}

            {(error || authError) && (
              <div className="alert alert-error mb-6 animate-shake"><Icon name="close" size={15} className="flex-shrink-0 mt-0.5" /><span>{error || authError}</span></div>
            )}

            {!demoMode && walletStatus && (
              <div className="border border-ink/15 p-3 mb-6 text-[11px]" style={{ color: "var(--text-secondary)" }}>
                Connected: <span className="mono text-ink">{walletStatus.address.slice(0, 10)}...{walletStatus.address.slice(-6)}</span>
                <span className="block mt-1 text-success">
                  {walletStatus.isOwner ? "Contract owner" : walletStatus.isInstitution ? "Authorized institution" : "Credential holder"}
                </span>
              </div>
            )}

            <p className="text-[10px] uppercase tracking-[0.2em] mb-3" style={{ color: "var(--text-tertiary)" }}>
              Select your role{!demoMode && checkingWallet && " · checking wallet..."}
            </p>

            <div className="border-t border-ink/15 mb-9">
              {roles.map((role) => {
                const active = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    onClick={() => role.available && setSelectedRole(role.id)}
                    disabled={!role.available}
                    className={`w-full flex items-center gap-4 py-4 border-b border-ink/15 text-left transition-normal ${role.available ? "hover:bg-ink/[.025] hover:pl-1" : "opacity-40 cursor-not-allowed"}`}
                  >
                    <span className={`w-9 h-9 flex items-center justify-center border transition-normal ${active ? "border-brass bg-brass/10 text-brass-dark" : "border-ink/15"}`}>
                      <Icon name={role.icon} size={17} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center gap-2 flex-wrap">
                        <span className="serif text-xl leading-none">{role.title}</span>
                        {!role.available && <span className="text-[9px] uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>Locked</span>}
                      </span>
                      <span className="block text-xs mt-1.5" style={{ color: "var(--text-tertiary)" }}>
                        {role.available ? role.description : role.reason}
                      </span>
                    </span>
                    <span className={`w-4 h-4 rounded-full border flex items-center justify-center flex-shrink-0 transition-normal ${active ? "border-brass bg-brass" : "border-ink/25"}`}>
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <button onClick={() => setRememberMe(!rememberMe)} className="flex items-center gap-3 mb-8 group">
              <span className={`w-4 h-4 flex items-center justify-center border transition-normal ${rememberMe ? "bg-ink border-ink" : "border-ink/30"}`}>
                {rememberMe && <Icon name="check" size={11} strokeWidth={3} className="text-white" />}
              </span>
              <span className="text-xs group-hover:text-brass-dark transition-normal" style={{ color: "var(--text-secondary)" }}>Remember me on this device</span>
            </button>

            <button onClick={handleLogin} disabled={loading || !selectedRole} className="btn-primary w-full !py-4">
              {loading ? <><span className="spinner" /> {demoMode ? "Entering the archive..." : "Connecting..."}</>
                : <>{demoMode ? <><Icon name="sparkles" size={16} /> Enter demo mode</> : <><Icon name="bolt" size={16} /> Connect wallet</>}</>}
            </button>

            {/* Demo toggle */}
            <div className="mt-8 border-t border-ink/15 pt-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="serif text-xl">Demo mode</p>
                  <p className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>Explore every feature instantly</p>
                </div>
                <button
                  onClick={() => toggleDemoMode(!demoMode)}
                  className="relative w-11 h-6 rounded-full transition-normal flex-shrink-0"
                  style={{ background: demoMode ? "var(--ink)" : "rgba(23,21,15,.18)" }}
                  aria-label="Toggle demo mode"
                >
                  <span className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all" style={{ left: demoMode ? "24px" : "4px" }} />
                </button>
              </div>
              <button onClick={() => setShowDemoInfo(!showDemoInfo)} className="text-[11px] mt-4 underline underline-offset-4 transition-normal hover:text-brass-dark" style={{ color: "var(--text-tertiary)" }}>
                {showDemoInfo ? "Hide details" : "What is demo mode?"}
              </button>
              {showDemoInfo && (
                <p className="text-[11px] leading-relaxed mt-3 animate-fade-in" style={{ color: "var(--text-secondary)" }}>
                  Demo mode simulates all wallet and blockchain actions so you can explore the entire app without setup. Disable it and connect MetaMask to use the live contract on Shardeum testnet.
                </p>
              )}
            </div>

            <div className="hairline my-8" />
            <p className="text-center text-xs" style={{ color: "var(--text-secondary)" }}>
              New to VeriChain?{" "}
              <Link href="/signup" className="border-b border-brass pb-0.5 text-brass-dark hover:text-ink transition-normal">Create an account</Link>
            </p>
          </div>
        </main>
      </div>
    </>
  );
}
