/**
 * VeriChain — Landing Page
 * "The Archive": editorial, paper-and-ink brand experience.
 */

import { useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import { useAuth, ROLES } from "../context/AuthContext";
import Brand from "../components/Brand";
import Icon from "../components/Icon";
import Reveal from "../components/Reveal";

const principles = [
  {
    title: "Soulbound, not promised",
    text: "Credentials are bound to a wallet at the contract level. There is no transfer button, no exception, and no policy to reinterpret.",
  },
  {
    title: "Verification without permission",
    text: "Anyone can check authenticity directly on-chain. No issuer hotline, no central registry, no gatekeeper between proof and person.",
  },
  {
    title: "Privacy that travels",
    text: "Inco Fully Homomorphic Encryption keeps sensitive details private even while a credential is being verified.",
  },
  {
    title: "Metadata with a home",
    text: "Details live on IPFS: durable, addressable, and independent of any single company's servers.",
  },
  {
    title: "Revocation in daylight",
    text: "When a credential is revoked, the change is public and immediate — visible to every verifier at once.",
  },
  {
    title: "Proof you can hold",
    text: "A signed PDF, a QR code, a public link. Achievements designed to be carried, shared, and kept.",
  },
];

const steps = [
  { number: "I", title: "Authorization", text: "The owner approves an institution wallet. Only approved issuers can mint." },
  { number: "II", title: "Issuance", text: "Metadata is pinned to IPFS; a non-transferable credential is minted to the recipient." },
  { number: "III", title: "Custody", text: "The holder keeps the credential in their wallet, with a link and certificate to share." },
  { number: "IV", title: "Verification", text: "Any verifier reads validity, issuer and status straight from the chain." },
];

const marquee = ["SOULBOUND BY DESIGN", "ON-CHAIN TRUTH", "INSTANT VERIFICATION", "PRIVATE BY DEFAULT", "BUILT TO OUTLAST"];

function CredentialSpecimen() {
  return (
    <div className="relative animate-float">
      {/* shadow sheet behind */}
      <div className="absolute inset-0 translate-x-4 translate-y-4 border border-ink/10 bg-paper-2" />

      <div className="glass-card relative p-7 md:p-8" style={{ borderColor: "rgba(23,21,15,.28)", boxShadow: "var(--shadow-lg)" }}>
        <div className="flex items-start justify-between border-b border-ink/15 pb-5">
          <div>
            <p className="serif text-xl leading-none">VeriChain</p>
            <p className="text-[9px] uppercase tracking-[0.24em] mt-2" style={{ color: "var(--text-tertiary)" }}>
              Credential Specimen
            </p>
          </div>
          <span className="chip chip-emerald"><Icon name="check" size={11} strokeWidth={3} /> Valid</span>
        </div>

        <div className="py-7">
          <p className="eyebrow mb-3">Bachelor's Degree</p>
          <h3 className="display text-3xl md:text-[34px] leading-tight text-ink">
            Bachelor of<br />Computer Science
          </h3>
          <p className="text-sm mt-3" style={{ color: "var(--text-secondary)" }}>Awarded for completing the CS program</p>
        </div>

        <div className="hairline" />
        <div className="grid grid-cols-2 gap-5 py-6">
          <div>
            <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Issued by</p>
            <p className="serif text-lg mt-1.5 leading-tight">Institute<br />of Technology</p>
          </div>
          <div>
            <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Issued to</p>
            <p className="serif text-lg mt-1.5">Alex Morgan</p>
          </div>
        </div>
        <div className="hairline" />

        <div className="flex items-center justify-between pt-5">
          <span className="mono text-[10px] uppercase tracking-wider" style={{ color: "var(--text-tertiary)" }}>
            Token № 0421 · Chain 8119
          </span>
          {/* wax-seal style monogram */}
          <span
            className="w-11 h-11 rounded-full flex items-center justify-center border border-brass/60"
            style={{ background: "rgba(168,132,78,.08)" }}
          >
            <span className="serif text-brass text-lg leading-none">V</span>
          </span>
        </div>
      </div>

      <p className="text-center text-[10px] uppercase tracking-[0.22em] mt-6" style={{ color: "var(--text-tertiary)" }}>
        Fig. 01 — A soulbound credential
      </p>
    </div>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const { isAuthenticated, loading, user } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (isAuthenticated) {
      const privileged = user?.role === ROLES.ADMIN || user?.role === ROLES.INSTITUTION;
      router.replace(privileged ? "/dashboard" : "/holder");
    }
  }, [isAuthenticated, loading, user, router]);

  return (
    <>
      <Head>
        <title>VeriChain — Proof of Achievement, Permanently Yours</title>
        <meta name="description" content="Issue non-transferable credentials and let anyone verify them on-chain. Quiet, permanent infrastructure for achievement." />
        <meta name="theme-color" content="#f5f2ec" />
      </Head>

      <div className="animated-bg min-h-screen overflow-hidden">
        {/* Navigation */}
        <nav
          className="fixed top-0 inset-x-0 z-50"
          style={{ background: "rgba(245,242,236,.9)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", borderBottom: "1px solid var(--border)" }}
        >
          <div className="max-w-7xl mx-auto px-6 h-[74px] flex items-center justify-between">
            <Brand size="sm" />
            <div className="hidden lg:flex items-center gap-7">
              <a href="#principles" className="nav-link">Principles</a>
              <a href="#process" className="nav-link">Process</a>
              <Link href="/verify" className="nav-link">Verify</Link>
            </div>
            <div className="flex items-center gap-5">
              <Link href="/login" className="hidden sm:inline-flex text-xs uppercase tracking-[0.14em] transition-normal hover:text-brass" style={{ color: "var(--text-secondary)" }}>
                Sign in
              </Link>
              <Link href="/signup" className="btn-primary !px-5 !py-2.5 !text-xs !uppercase !tracking-[0.12em]">
                Enter the app <Icon name="arrowUpRight" size={14} />
              </Link>
            </div>
          </div>
        </nav>

        <main className="relative z-10">
          {/* Hero */}
          <section className="max-w-7xl mx-auto px-6 pt-36 md:pt-44 pb-20 md:pb-28">
            <div className="grid lg:grid-cols-12 gap-14 lg:gap-10 items-center">
              <div className="lg:col-span-7 animate-fade-in-up">
                <span className="eyebrow mb-8">Decentralized credential infrastructure</span>
                <h1 className="display text-[clamp(3.1rem,7.4vw,6.4rem)] text-ink">
                  Achievement,<br />
                  <span className="serif-italic">permanently</span> yours.
                </h1>
                <p className="mt-8 max-w-lg text-[15px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  VeriChain is quiet infrastructure for credentials that anyone can verify, everyone can trust, and no one can take away.
                </p>

                <div className="mt-10 flex flex-wrap items-center gap-7">
                  <Link href="/signup" className="btn-primary !px-7 !py-3.5">
                    Begin issuing <Icon name="arrowRight" size={16} />
                  </Link>
                  <Link href="/verify" className="group inline-flex items-center gap-2 text-sm font-medium border-b border-ink/30 pb-1 transition-normal hover:border-brass hover:text-brass-dark">
                    Verify a credential <Icon name="arrowUpRight" size={15} className="transition-normal group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                </div>

                <div className="mt-16 grid grid-cols-3 gap-5 max-w-lg border-t border-ink/15 pt-7">
                  {[
                    { value: "100%", label: "On-chain truth" },
                    { value: "0", label: "Intermediaries" },
                    { value: "∞", label: "Ownership" },
                  ].map((stat) => (
                    <div key={stat.label}>
                      <p className="display text-4xl md:text-5xl text-ink">{stat.value}</p>
                      <p className="text-[9px] uppercase tracking-[0.18em] mt-2" style={{ color: "var(--text-tertiary)" }}>{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 px-4 lg:px-0 animate-fade-in-up" style={{ animationDelay: "0.18s" }}>
                <CredentialSpecimen />
              </div>
            </div>
          </section>

          {/* Marquee */}
          <div className="border-y border-ink/15 py-4 overflow-hidden">
            <div className="flex animate-marquee whitespace-nowrap">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex items-center">
                  {marquee.map((item) => (
                    <span key={item} className="flex items-center text-[10px] uppercase tracking-[0.28em] mx-7" style={{ color: "var(--text-secondary)" }}>
                      <span className="w-1 h-1 bg-brass rotate-45 mr-7" /> {item}
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Principles */}
          <section id="principles" className="max-w-7xl mx-auto px-6 py-24 md:py-32">
            <div className="grid lg:grid-cols-12 gap-12">
              <Reveal className="lg:col-span-4">
                <div className="lg:sticky lg:top-28">
                  <span className="eyebrow mb-6">01 / Principles</span>
                  <h2 className="display text-4xl md:text-5xl leading-[1.05]">
                    A quieter kind<br />of <span className="serif-italic">trust.</span>
                  </h2>
                  <p className="mt-6 max-w-xs text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    Every decision removes a middleman and puts verification back in the hands of the person holding the proof.
                  </p>
                </div>
              </Reveal>

              <div className="lg:col-span-8">
                {principles.map((item, index) => (
                  <Reveal key={item.title} delay={index * 60}>
                    <div className="group grid grid-cols-[48px_1fr] md:grid-cols-[80px_1fr_24px] gap-4 md:gap-6 py-7 border-t border-ink/15 items-start transition-normal hover:border-brass/60">
                      <span className="serif text-2xl text-brass">0{index + 1}</span>
                      <div>
                        <h3 className="serif text-2xl md:text-3xl mb-2 transition-normal group-hover:text-brass-dark">{item.title}</h3>
                        <p className="text-sm max-w-xl leading-relaxed" style={{ color: "var(--text-secondary)" }}>{item.text}</p>
                      </div>
                      <Icon name="arrowUpRight" size={18} className="hidden md:block mt-2 opacity-0 group-hover:opacity-100 transition-normal text-brass" />
                    </div>
                  </Reveal>
                ))}
                <div className="border-t border-ink/15" />
              </div>
            </div>
          </section>

          {/* Process */}
          <section id="process" className="border-y border-ink/15 bg-paper-2/60">
            <div className="max-w-7xl mx-auto px-6 py-24 md:py-28">
              <Reveal className="text-center max-w-2xl mx-auto mb-16">
                <span className="eyebrow mb-6">02 / The process</span>
                <h2 className="display text-4xl md:text-5xl">Four steps. <span className="serif-italic">No gatekeepers.</span></h2>
              </Reveal>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
                {steps.map((step, index) => (
                  <Reveal key={step.number} delay={index * 90}>
                    <div className="border-t border-ink pt-5">
                      <div className="flex items-baseline justify-between mb-8">
                        <span className="serif text-4xl text-brass">{step.number}</span>
                        <span className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Step {index + 1}</span>
                      </div>
                      <h3 className="serif text-2xl mb-3">{step.title}</h3>
                      <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>{step.text}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* Quote */}
          <section className="max-w-4xl mx-auto px-6 py-24 md:py-32 text-center">
            <Reveal>
              <span className="serif text-6xl text-brass leading-none">“</span>
              <blockquote className="display text-3xl md:text-5xl leading-tight mt-3">
                The credential is the proof — <span className="serif-italic">not a promise</span> that someone will vouch for it later.
              </blockquote>
              <p className="text-[10px] uppercase tracking-[0.24em] mt-8" style={{ color: "var(--text-tertiary)" }}>The VeriChain principle</p>
            </Reveal>
          </section>

          {/* CTA */}
          <section className="max-w-7xl mx-auto px-6 pb-24 md:pb-32">
            <Reveal>
              <div className="relative overflow-hidden px-8 md:px-16 py-20 md:py-24" style={{ background: "var(--ink)" }}>
                <div className="absolute top-0 left-0 w-full h-px bg-brass" />
                <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full border border-brass/20" />
                <div className="absolute -right-4 -top-4 w-72 h-72 rounded-full border border-brass/10" />
                <div className="relative max-w-2xl">
                  <span className="eyebrow !text-brass mb-7">Begin</span>
                  <h2 className="display text-4xl md:text-6xl text-paper">
                    Make achievement<br /><span className="serif-italic !text-brass">impossible to fake.</span>
                  </h2>
                  <p className="text-sm mt-6 max-w-md" style={{ color: "rgba(245,242,236,.6)" }}>
                    Join the shift from self-claimed credentials to verifiable proof-of-achievement.
                  </p>
                  <div className="mt-10 flex flex-wrap gap-4">
                    <Link href="/signup" className="inline-flex items-center gap-2 px-7 py-3.5 bg-paper text-ink text-sm font-medium rounded-[3px] transition-normal hover:bg-brass hover:text-white">
                      Create an account <Icon name="arrowRight" size={16} />
                    </Link>
                    <Link href="/login" className="inline-flex items-center px-7 py-3.5 border border-paper/30 text-paper text-sm rounded-[3px] transition-normal hover:border-brass hover:text-brass">
                      Explore demo mode
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </section>
        </main>

        {/* Footer */}
        <footer className="relative z-10 border-t border-ink/15 overflow-hidden">
          <div className="max-w-7xl mx-auto px-6 py-14 grid md:grid-cols-12 gap-10">
            <div className="md:col-span-5">
              <Brand size="md" showTagline />
              <p className="text-sm mt-5 max-w-xs" style={{ color: "var(--text-secondary)" }}>
                Public, append-only truth for achievements. Built on Shardeum, Inco FHE and IPFS.
              </p>
            </div>
            <div className="md:col-span-3">
              <p className="text-[10px] uppercase tracking-[0.2em] mb-5 text-brass-dark">Explore</p>
              <div className="flex flex-col gap-3 text-sm">
                <a href="#principles" className="hover:text-brass transition-normal">Principles</a>
                <a href="#process" className="hover:text-brass transition-normal">Process</a>
                <Link href="/verify" className="hover:text-brass transition-normal">Verify</Link>
              </div>
            </div>
            <div className="md:col-span-2">
              <p className="text-[10px] uppercase tracking-[0.2em] mb-5 text-brass-dark">Account</p>
              <div className="flex flex-col gap-3 text-sm">
                <Link href="/login" className="hover:text-brass transition-normal">Sign in</Link>
                <Link href="/signup" className="hover:text-brass transition-normal">Register</Link>
              </div>
            </div>
            <div className="md:col-span-2">
              <p className="text-[10px] uppercase tracking-[0.2em] mb-5 text-brass-dark">Network</p>
              <div className="flex flex-col gap-3 text-sm">
                <span>Shardeum · 8119</span>
                <span>Inco FHE</span>
              </div>
            </div>
          </div>
          <div className="max-w-7xl mx-auto px-6 pb-6 flex flex-wrap justify-between gap-3 text-[10px] uppercase tracking-[0.18em]" style={{ color: "var(--text-tertiary)" }}>
            <span>© {new Date().getFullYear()} VeriChain · MIT License</span>
            <span>Designed to outlast the argument</span>
          </div>
          <div className="select-none overflow-hidden -mb-6">
            <p className="serif uppercase text-[19vw] leading-[0.8] text-center whitespace-nowrap" style={{ color: "rgba(23,21,15,.045)" }}>VeriChain</p>
          </div>
        </footer>
      </div>
    </>
  );
}
