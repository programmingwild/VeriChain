/**
 * VeriChain Signup — two-step editorial registration.
 */

import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import { useAuth, ROLES } from "../context/AuthContext";
import Brand from "../components/Brand";
import Icon from "../components/Icon";

export default function SignupPage() {
  const router = useRouter();
  const { login, isAuthenticated, loading: authLoading, error: authError } = useAuth();

  const [step, setStep] = useState(1);
  const [selectedRole, setSelectedRole] = useState("");
  const [formData, setFormData] = useState({
    displayName: "", email: "", institutionName: "", institutionType: "", agreeTerms: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (isAuthenticated && mounted) router.push("/dashboard");
  }, [isAuthenticated, mounted, router]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };
  const handleRoleSelect = (role) => { setSelectedRole(role); setStep(2); };

  const handleSignup = async () => {
    if (!formData.agreeTerms) { setError("Please agree to the terms and conditions"); return; }
    setLoading(true);
    setError("");
    try {
      await login(null, true);
      localStorage.setItem("verichain_profile", JSON.stringify({ ...formData, role: selectedRole, createdAt: new Date().toISOString() }));
      router.push("/dashboard");
    } catch (err) {
      setError(err.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    { id: ROLES.INSTITUTION, title: "Institution", description: "Universities, companies and certification bodies", icon: "building", features: ["Issue credentials", "Manage recipients", "Track issuance"] },
    { id: ROLES.HOLDER, title: "Credential Holder", description: "Students, professionals and certificate holders", icon: "graduation", features: ["View credentials", "Share verifiable links", "Export certificates"] },
  ];

  const institutionTypes = ["University", "College", "Training Provider", "Professional Association", "Corporate", "Government", "Other"];

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center animated-bg"><div className="glass-card p-10"><div className="loading-spinner mx-auto" /></div></div>;
  }

  return (
    <>
      <Head>
        <title>Create Account — VeriChain</title>
        <meta name="description" content="Create your VeriChain account." />
      </Head>

      <div className="min-h-screen animated-bg flex">
        <aside className="relative hidden lg:flex lg:w-1/2 flex-col justify-between p-12 xl:p-16 border-r border-ink/10">
          <Brand size="sm" />
          <div className="max-w-md">
            <span className="eyebrow mb-7">The archive / Register</span>
            <h1 className="display text-5xl xl:text-6xl leading-[1.02]">
              A record nobody<br />can <span className="serif-italic">forge.</span>
            </h1>
            <p className="mt-7 text-sm leading-relaxed max-w-sm" style={{ color: "var(--text-secondary)" }}>
              Two minutes to set up. A lifetime of portable, verifiable achievements stored where they belong — with you.
            </p>
            <div className="mt-12 flex flex-wrap gap-2">
              <span className="chip">No passwords</span>
              <span className="chip">Wallet identity</span>
              <span className="chip chip-emerald">Free to use</span>
            </div>
          </div>
          <p className="text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Shardeum · Inco FHE · IPFS</p>
        </aside>

        <main className="relative z-10 w-full lg:w-1/2 flex items-center justify-center px-6 py-14 bg-card">
          <div className="w-full max-w-[540px] animate-fade-in-up">
            <div className="lg:hidden mb-10"><Brand size="md" /></div>

            {/* Stepper */}
            <div className="flex items-center gap-4 mb-10">
              {["Choose role", "Your details"].map((label, index) => {
                const n = index + 1;
                const done = step > n;
                const active = step === n;
                return (
                  <div key={label} className="flex items-center gap-4">
                    {index > 0 && <span className="w-12 h-px" style={{ background: step >= 2 ? "var(--brass)" : "var(--border-strong)" }} />}
                    <div className="flex items-center gap-2.5">
                      <span className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs transition-normal ${active || done ? "border-ink bg-ink text-white" : "border-ink/25"}`} style={{ color: active || done ? "#fff" : "var(--text-tertiary)" }}>
                        {done ? <Icon name="check" size={13} strokeWidth={3} /> : n}
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.16em]" style={{ color: active ? "var(--ink)" : "var(--text-tertiary)" }}>{label}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {step === 1 && (
              <div>
                <div className="flex items-baseline justify-between mb-3">
                  <h2 className="display text-4xl">Join VeriChain</h2>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-brass-dark">01 / 02</span>
                </div>
                <p className="text-sm mb-9" style={{ color: "var(--text-secondary)" }}>Select how you will use the platform.</p>

                <div className="grid sm:grid-cols-2 gap-4">
                  {roles.map((role) => (
                    <button
                      key={role.id}
                      onClick={() => handleRoleSelect(role.id)}
                      className="glass-card-interactive p-6 text-left"
                    >
                      <span className="w-11 h-11 flex items-center justify-center border border-ink/15 mb-5 transition-normal group-hover:border-brass text-brass-dark">
                        <Icon name={role.icon} size={21} />
                      </span>
                      <h3 className="serif text-2xl mb-2">{role.title}</h3>
                      <p className="text-xs leading-relaxed mb-5" style={{ color: "var(--text-tertiary)" }}>{role.description}</p>
                      <div className="hairline mb-4" />
                      <ul className="space-y-2">
                        {role.features.map((feature) => (
                          <li key={feature} className="flex items-center gap-2 text-[11px]" style={{ color: "var(--text-secondary)" }}>
                            <Icon name="check" size={12} className="text-brass-dark" /> {feature}
                          </li>
                        ))}
                      </ul>
                    </button>
                  ))}
                </div>

                <div className="hairline my-9" />
                <p className="text-center text-xs" style={{ color: "var(--text-secondary)" }}>
                  Already have an account?{" "}
                  <Link href="/login" className="border-b border-brass pb-0.5 text-brass-dark hover:text-ink transition-normal">Sign in</Link>
                </p>
              </div>
            )}

            {step === 2 && (
              <div>
                <button onClick={() => setStep(1)} className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] mb-8 transition-normal hover:text-brass-dark" style={{ color: "var(--text-tertiary)" }}>
                  <Icon name="chevronRight" size={15} className="rotate-180" /> Back
                </button>

                <div className="mb-9">
                  <div className="w-12 h-12 flex items-center justify-center border border-brass/50 bg-brass/5 mb-5 text-brass-dark">
                    <Icon name={selectedRole === ROLES.INSTITUTION ? "building" : "graduation"} size={22} />
                  </div>
                  <div className="flex items-baseline justify-between">
                    <h2 className="display text-4xl">{selectedRole === ROLES.INSTITUTION ? "Institution details" : "Your details"}</h2>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-brass-dark">02 / 02</span>
                  </div>
                  <p className="text-sm mt-3" style={{ color: "var(--text-secondary)" }}>Complete your profile to continue.</p>
                </div>

                {(error || authError) && (
                  <div className="alert alert-error mb-6 animate-shake"><Icon name="close" size={15} className="flex-shrink-0 mt-0.5" /><span>{error || authError}</span></div>
                )}

                <div className="space-y-5">
                  <div>
                    <label className="form-label">{selectedRole === ROLES.INSTITUTION ? "Contact name" : "Display name"}</label>
                    <input type="text" name="displayName" value={formData.displayName} onChange={handleInputChange} placeholder="John Doe" className="glass-input" />
                  </div>
                  <div>
                    <label className="form-label">Email address</label>
                    <input type="email" name="email" value={formData.email} onChange={handleInputChange} placeholder="john@example.com" className="glass-input" />
                  </div>
                  {selectedRole === ROLES.INSTITUTION && (
                    <>
                      <div>
                        <label className="form-label">Institution name</label>
                        <input type="text" name="institutionName" value={formData.institutionName} onChange={handleInputChange} placeholder="Institute of Technology" className="glass-input" />
                      </div>
                      <div>
                        <label className="form-label">Institution type</label>
                        <select name="institutionType" value={formData.institutionType} onChange={handleInputChange} className="glass-select">
                          <option value="">Select type...</option>
                          {institutionTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                        </select>
                      </div>
                    </>
                  )}
                  <div className="flex items-start gap-3 pt-2">
                    <button onClick={() => setFormData((prev) => ({ ...prev, agreeTerms: !prev.agreeTerms }))} className={`w-4 h-4 mt-1 flex-shrink-0 flex items-center justify-center border transition-normal ${formData.agreeTerms ? "bg-ink border-ink" : "border-ink/30"}`}>
                      {formData.agreeTerms && <Icon name="check" size={11} strokeWidth={3} className="text-white" />}
                    </button>
                    <span className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      I agree to the <span className="text-brass-dark border-b border-brass/50">Terms of Service</span> and <span className="text-brass-dark border-b border-brass/50">Privacy Policy</span>
                    </span>
                  </div>
                </div>

                <button onClick={handleSignup} disabled={loading || !formData.agreeTerms} className="btn-primary w-full !py-4 mt-9">
                  {loading ? <><span className="spinner" /> Creating account...</> : <><Icon name="bolt" size={16} /> Connect wallet & sign up</>}
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  );
}
