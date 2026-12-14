/**
 * VeriChain Admin - System Settings Page
 * Windows 11 Fluent Design
 */

import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import { useAuth, ROLES } from "../../context/AuthContext";
import {
  connectWallet, switchNetwork, CONTRACT_ADDRESS, CHAIN_ID, getNetworkConfig,
} from "../../utils/contract";
import Header from "../../components/Header";
import BackButton from "../../components/BackButton";

// V2-only functions; V1 (the deployed contract) does not expose them.
const V2_ABI = [
  "function paused() view returns (bool)",
  "function ADMIN_ROLE() view returns (bytes32)",
  "function hasRole(bytes32 role, address account) view returns (bool)",
  "function pause()",
  "function unpause()",
];

const STORAGE_KEY = "verichain_admin_settings";
const LOCAL_KEYS = ["defaultExpirationDays", "maxBatchSize", "requireMetadataValidation", "allowExpiredRevocation"];

export default function SettingsPage() {
  const router = useRouter();
  const { user, isAuthenticated, loading, hasRole, isDemoUser } = useAuth();
  const [settings, setSettings] = useState({
    contractPaused: false,
    defaultExpirationDays: 365,
    maxBatchSize: 50,
    requireMetadataValidation: true,
    allowExpiredRevocation: false,
  });
  const [actionLoading, setActionLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [pauseAvailable, setPauseAvailable] = useState(false);
  const [contractVersion, setContractVersion] = useState("v1");

  useEffect(() => {
    if (!loading && (!isAuthenticated || !hasRole(ROLES.ADMIN))) {
      router.push("/login?redirect=/admin/settings");
    }
  }, [loading, isAuthenticated, hasRole, router]);

  // Persist local preferences and detect whether the deployed contract
  // actually supports pause/unpause.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      setSettings((prev) => ({
        ...prev,
        ...Object.fromEntries(LOCAL_KEYS.filter((k) => k in saved).map((k) => [k, saved[k]])),
        contractPaused: isDemoUser ? Boolean(saved.contractPaused) : prev.contractPaused,
      }));
    } catch { /* keep defaults */ }
  }, [isDemoUser]);

  useEffect(() => {
    if (isDemoUser || !CONTRACT_ADDRESS) return;
    let active = true;
    (async () => {
      try {
        const network = getNetworkConfig(CHAIN_ID);
        const provider = new ethers.JsonRpcProvider(network.rpcUrl, CHAIN_ID);
        const contract = new ethers.Contract(CONTRACT_ADDRESS, V2_ABI, provider);
        const paused = await contract.paused();
        if (!active) return;
        setPauseAvailable(true);
        setContractVersion("v2");
        setSettings((prev) => ({ ...prev, contractPaused: Boolean(paused) }));
      } catch {
        if (active) {
          setPauseAvailable(false);
          setContractVersion("v1");
        }
      }
    })();
    return () => { active = false; };
  }, [isDemoUser]);

  const persistLocal = (next) => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      LOCAL_KEYS.forEach((key) => { saved[key] = next[key]; });
      if (isDemoUser) saved.contractPaused = next.contractPaused;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch { /* storage unavailable — in-memory still works */ }
  };

  const handleToggle = async (key) => {
    setError("");
    const next = !settings[key];

    if (key !== "contractPaused") {
      setSettings((prev) => ({ ...prev, [key]: next }));
      setSuccess(`Setting updated: ${key} (save to persist)`);
      return;
    }

    if (isDemoUser) {
      setSettings((prev) => ({ ...prev, contractPaused: next }));
      persistLocal({ ...settings, contractPaused: next });
      setSuccess("Demo pause state saved locally (no transaction).");
      return;
    }

    if (!pauseAvailable) {
      setError("Pause is not supported by the deployed V1 contract. Deploy VeriChainCredentialV2 to enable on-chain pause/unpause.");
      return;
    }

    setActionLoading(true);
    try {
      const walletData = await connectWallet();
      let signer = walletData.signer;
      if (walletData.chainId !== CHAIN_ID) {
        await switchNetwork(CHAIN_ID);
        signer = (await connectWallet()).signer;
      }
      const contract = new ethers.Contract(CONTRACT_ADDRESS, V2_ABI, signer);
      const role = await contract.ADMIN_ROLE();
      if (!(await contract.hasRole(role, await signer.getAddress()))) {
        throw new Error("Connected wallet does not have ADMIN_ROLE");
      }
      const tx = next ? await contract.pause() : await contract.unpause();
      await tx.wait();
      setSettings((prev) => ({ ...prev, contractPaused: next }));
      setSuccess(next ? "Contract paused on-chain." : "Contract unpaused on-chain.");
    } catch (err) {
      setError(err.reason || err.message || "Failed to change pause state");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSave = () => {
    persistLocal(settings);
    setSuccess("Local preferences saved. On-chain pause changes require a transaction.");
  };

  if (loading || !isAuthenticated || !hasRole(ROLES.ADMIN)) {
    return (
      <div className="min-h-screen flex items-center justify-center animated-bg">
        <div className="glass-card p-8 rounded-lg">
          <div className="loading-spinner mx-auto"></div>
        </div>
      </div>
    );
  }

  const settingsGroups = [
    {
      title: "Contract Controls",
      icon: "⚙️",
      settings: [
        {
          key: "contractPaused",
          label: "Pause Contract",
          description: pauseAvailable
            ? "Temporarily disable all contract operations (V2, on-chain)"
            : isDemoUser
              ? "Demo only — simulated locally, no transaction is sent"
              : "Unavailable on V1 — deploy VeriChainCredentialV2 to enable pause/unpause",
          type: "toggle",
          danger: true,
        },
      ],
    },
    {
      title: "Credential Settings",
      icon: "📜",
      settings: [
        {
          key: "defaultExpirationDays",
          label: "Default Expiration (Days)",
          description: "Default number of days until credentials expire",
          type: "number",
        },
        {
          key: "maxBatchSize",
          label: "Max Batch Size",
          description: "Maximum credentials per batch operation",
          type: "number",
        },
      ],
    },
    {
      title: "Validation",
      icon: "✅",
      settings: [
        {
          key: "requireMetadataValidation",
          label: "Require Metadata Validation",
          description: "Validate metadata schema before issuance",
          type: "toggle",
        },
        {
          key: "allowExpiredRevocation",
          label: "Allow Expired Revocation",
          description: "Allow revoking already expired credentials",
          type: "toggle",
        },
      ],
    },
  ];

  return (
    <>
      <Head>
        <title>System Settings - VeriChain Admin</title>
        <meta name="description" content="Configure system settings" />
      </Head>

      <div className="min-h-screen animated-bg">
        <div className="floating-orbs">
          <div className="orb orb-1"></div>
          <div className="orb orb-2"></div>
          <div className="orb orb-3"></div>
        </div>

        <Header />

        <main className="relative z-10 max-w-4xl mx-auto px-4 py-8">
          {/* Back Button */}
          <BackButton fallbackPath="/dashboard" />

          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm mb-6" style={{ color: 'var(--text-tertiary)' }}>
            <Link href="/dashboard" className="hover:opacity-80 transition-normal" style={{ color: 'var(--text-secondary)' }}>
              Dashboard
            </Link>
            <span>/</span>
            <span style={{ color: 'var(--text-primary)' }}>System Settings</span>
          </div>

          {/* Page Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                System Settings
              </h1>
              <p style={{ color: 'var(--text-secondary)' }}>
                Configure contract and system parameters
              </p>
            </div>
            <button
              onClick={handleSave}
              disabled={actionLoading}
              className="btn-primary px-6 py-2.5 rounded-lg"
            >
              {actionLoading ? (
                <span className="flex items-center gap-2">
                  <div className="spinner"></div>
                  Saving...
                </span>
              ) : (
                "Save All Changes"
              )}
            </button>
          </div>

          {/* Success Alert */}
          {success && (
            <div className="alert alert-success mb-6 animate-fade-in">
              <span>✅</span>
              <span>{success}</span>
            </div>
          )}

          {error && (
            <div className="alert alert-error mb-6 animate-fade-in">
              <span>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          {/* Settings Groups */}
          <div className="space-y-6">
            {settingsGroups.map((group) => (
              <div key={group.title} className="glass-card rounded-lg overflow-hidden">
                <div className="px-6 py-4 flex items-center gap-3" style={{ borderBottom: '1px solid var(--acrylic-border)' }}>
                  <span className="text-xl">{group.icon}</span>
                  <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>{group.title}</h2>
                </div>
                <div>
                  {group.settings.map((setting) => (
                    <div
                      key={setting.key}
                      className="px-6 py-4 flex items-center justify-between gap-4"
                      style={{ borderBottom: '1px solid var(--acrylic-border)' }}
                    >
                      <div>
                        <h3 className="font-medium" style={{ color: 'var(--text-primary)' }}>{setting.label}</h3>
                        <p className="text-sm" style={{ color: 'var(--text-tertiary)' }}>{setting.description}</p>
                      </div>
                      {setting.type === "toggle" ? (
                        <button
                          onClick={() => handleToggle(setting.key)}
                           disabled={actionLoading || (setting.key === "contractPaused" && !pauseAvailable && !isDemoUser)}
                           title={setting.key === "contractPaused" && !pauseAvailable && !isDemoUser ? "Requires VeriChainCredentialV2" : undefined}
                          className="relative w-12 h-7 rounded-full transition-normal"
                          style={{
                            background: settings[setting.key]
                              ? (setting.danger ? '#b85c5c' : '#5d8a66')
                              : 'var(--bg-tertiary)'
                          }}
                        >
                          <span
                            className="absolute top-1 w-5 h-5 bg-white rounded-full transition-normal"
                            style={{ left: settings[setting.key] ? '1.5rem' : '0.25rem' }}
                          />
                        </button>
                      ) : (
                        <input
                          type="number"
                          value={settings[setting.key]}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              [setting.key]: parseInt(e.target.value) || 0,
                            }))
                          }
                          className="glass-input w-24 text-center"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Contract Info */}
          <div className="glass-card rounded-lg p-6 mt-6">
            <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Contract Information</h2>
            <div className="grid md:grid-cols-2 gap-4 text-sm">
              <div>
                <p style={{ color: 'var(--text-tertiary)' }}>Contract Address</p>
                <p className="font-mono break-all" style={{ color: 'var(--text-primary)' }}>{CONTRACT_ADDRESS || "Not configured"}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-tertiary)' }}>Network</p>
                <p style={{ color: 'var(--text-primary)' }}>{getNetworkConfig(CHAIN_ID).name} (Chain ID: {CHAIN_ID})</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-tertiary)' }}>Contract Version</p>
                <p style={{ color: 'var(--text-primary)' }}>
                  {contractVersion === "v2" ? "VeriChainCredentialV2" : "VeriChainCredential (V1)"}
                </p>
              </div>
              <div>
                <p style={{ color: 'var(--text-tertiary)' }}>Owner</p>
                <p className="font-mono" style={{ color: 'var(--text-primary)' }}>{user?.address?.slice(0, 20)}...</p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
