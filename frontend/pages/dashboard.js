/**
 * VeriChain Dashboard — editorial control center.
 */

import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import { useAuth, ROLES } from "../context/AuthContext";
import { getContractActivity, getExplorerUrl, getNetworkConfig, CHAIN_ID } from "../utils/contract";
import Header from "../components/Header";
import Icon from "../components/Icon";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, loading, logout, hasRole, isDemoUser } = useAuth();
  const [stats, setStats] = useState({ credentials: 0, issued: 0, verified: 0 });
  const [activity, setActivity] = useState([]);
  const [activitySource, setActivitySource] = useState("demo");

  useEffect(() => {
    if (!loading && !isAuthenticated) router.push("/login?redirect=/dashboard");
  }, [loading, isAuthenticated, router]);

  useEffect(() => {
    try {
      const isIssuer = user?.role === ROLES.INSTITUTION || user?.role === ROLES.ADMIN;
      const issued = JSON.parse(localStorage.getItem("demo_credentials") || "[]");
      const held = JSON.parse(localStorage.getItem("verichain_credentials") || "[]");
      const relevant = isIssuer ? issued : held;
      const active = relevant.filter((c) => {
        const status = String(c.status || "").toLowerCase();
        return c.isRevoked !== true && status !== "revoked" && c.isValid !== false;
      });
      setStats({
        credentials: relevant.length,
        issued: isIssuer ? issued.length : held.length,
        verified: active.length,
      });
    } catch { /* keep zero state */ }
  }, [user?.role]);

  // Demo sessions show sample activity; real sessions read contract events.
  // This effect must be declared before the early return (Rules of Hooks).
  useEffect(() => {
    if (loading || !isAuthenticated || !user?.address) return;
    const demoFeed = [
      { action: "Demo credential issued", time: "Simulated locally", icon: "file" },
      { action: "Demo mode active", time: "No on-chain transaction", icon: "sparkles" },
    ];
    setActivity(demoFeed);
    setActivitySource("demo");
    if (isDemoUser) return;

    let cancelled = false;
    (async () => {
      const result = await getContractActivity({
        holder: user.role === ROLES.HOLDER ? user.address : null,
        issuer: hasRole(ROLES.INSTITUTION) ? user.address : null,
        limit: 6,
      });
      if (cancelled || !result.success || result.activity.length === 0) return;

      const describe = {
        issued: { action: "Credential #tokenId issued", icon: "file" },
        revoked: { action: "Credential #tokenId revoked", icon: "close" },
        authorized: { action: "Institution authorized", icon: "building" },
        deauthorized: { action: "Institution authorization revoked", icon: "close" },
      };
      setActivity(
        result.activity.map((event) => {
          const template = describe[event.type] || { action: "On-chain event", icon: "network" };
          return {
            action: template.action.replace("tokenId", event.tokenId ?? "?"),
            time: event.date ? event.date.toLocaleString() : "On-chain",
            icon: template.icon,
            txHash: event.txHash,
          };
        })
      );
      setActivitySource("chain");
    })();
    return () => { cancelled = true; };
  }, [loading, isAuthenticated, isDemoUser, hasRole, user?.address, user?.role]);

  if (loading || !isAuthenticated) {
    return <div className="min-h-screen flex items-center justify-center animated-bg"><div className="glass-card p-10"><div className="loading-spinner mx-auto" /></div></div>;
  }

  const quickActions = {
    [ROLES.ADMIN]: [
      { title: "Manage institutions", icon: "building", href: "/admin/institutions" },
      { title: "System settings", icon: "settings", href: "/admin/settings" },
      { title: "View analytics", icon: "chart", href: "/admin/analytics" },
      { title: "Issue credentials", icon: "file", href: "/issue" },
    ],
    [ROLES.INSTITUTION]: [
      { title: "Issue credential", icon: "file", href: "/issue" },
      { title: "View issued", icon: "layers", href: "/credentials/issued" },
      { title: "Batch issue", icon: "users", href: "/issue/batch" },
      { title: "Private issue", icon: "lock", href: "/issue-hybrid" },
    ],
    [ROLES.HOLDER]: [
      { title: "My credentials", icon: "graduation", href: "/credentials" },
      { title: "Verify credential", icon: "shieldCheck", href: "/verify" },
      { title: "Share profile", icon: "share", href: "/profile/share" },
      { title: "Settings", icon: "settings", href: "/settings" },
    ],
  };

  const actions = quickActions[user?.role] || quickActions[ROLES.HOLDER];
  const roleLabel = user?.role === ROLES.INSTITUTION ? "Institution" : user?.role === ROLES.ADMIN ? "Administrator" : "Credential Holder";

  return (
    <>
      <Head>
        <title>Dashboard — VeriChain</title>
        <meta name="description" content="Your VeriChain control center" />
      </Head>

      <div className="animated-bg min-h-screen">
        <Header />

        <main className="relative z-10 max-w-7xl mx-auto px-6 py-12 md:py-16">
          {/* Welcome */}
          <div className="animate-fade-in-up border-b border-ink/15 pb-12 mb-12">
            <div className="flex flex-wrap items-end justify-between gap-8">
              <div>
                <span className="eyebrow mb-6">Control center / Overview</span>
                <h1 className="display text-5xl md:text-6xl leading-none">
                  Welcome back,<br /><span className="serif-italic">{user?.displayName || "friend"}.</span>
                </h1>
                <p className="mt-6 text-sm" style={{ color: "var(--text-secondary)" }}>
                  Here is the current state of your credentials and activity.
                </p>
              </div>
              <div className="flex flex-col items-start gap-4">
                <div className="border border-ink/15 px-5 py-3 bg-card">
                  <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Connected wallet</p>
                  <p className="mono text-xs mt-1.5">{user?.address?.slice(0, 12)}...{user?.address?.slice(-6)}</p>
                </div>
                <span className="chip chip-emerald"><span className="w-1 h-1 bg-current rotate-45 animate-pulse-slow" /> {getNetworkConfig(CHAIN_ID).name} · Chain {CHAIN_ID}</span>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-ink/15 border-l border-ink/15 mb-16">
            {[
              { label: "Total credentials", value: stats.credentials, hint: "In your archive" },
              { label: hasRole(ROLES.INSTITUTION) ? "Issued by you" : "Received", value: stats.issued, hint: "Lifetime" },
              { label: "Active credentials", value: stats.verified, hint: "Not revoked" },
              { label: "Network", value: String(CHAIN_ID), hint: getNetworkConfig(CHAIN_ID).name },
            ].map((stat, index) => (
              <div key={stat.label} className="p-6 md:p-7 border-r border-b border-ink/15 animate-fade-in-up" style={{ animationDelay: `${index * 80}ms` }}>
                <p className="text-[9px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>{stat.label}</p>
                <p className="display text-5xl md:text-6xl mt-5">{stat.value}</p>
                <p className="text-[11px] mt-2 text-brass-dark">{stat.hint}</p>
              </div>
            ))}
          </div>

          {/* Quick actions */}
          <div className="mb-16">
            <div className="flex items-baseline justify-between mb-8">
              <h2 className="display text-3xl">Quick actions</h2>
              <span className="text-[10px] uppercase tracking-[0.2em]" style={{ color: "var(--text-tertiary)" }}>Everything one click away</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-ink/10 border border-ink/10">
              {actions.map((action, index) => (
                <Link key={action.title} href={action.href} className="group bg-card p-7 transition-normal hover:bg-paper-2 animate-fade-in-up" style={{ animationDelay: `${index * 70}ms` }}>
                  <div className="flex items-start justify-between mb-10">
                    <Icon name={action.icon} size={21} className="text-brass-dark" />
                    <Icon name="arrowUpRight" size={16} className="opacity-0 -translate-x-1 translate-y-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 transition-normal" />
                  </div>
                  <p className="serif text-xl leading-tight">{action.title}</p>
                  <p className="text-[10px] uppercase tracking-[0.16em] mt-2" style={{ color: "var(--text-tertiary)" }}>Open</p>
                </Link>
              ))}
            </div>
          </div>

          {/* Activity + profile */}
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="animate-fade-in-up">
              <div className="flex items-baseline justify-between border-b border-ink/15 pb-5 mb-2">
                <h2 className="display text-3xl">Recent activity</h2>
                <span className="text-[10px] uppercase tracking-[0.2em] text-brass-dark">
                  {activitySource === "chain" ? "On-chain" : activitySource === "demo" ? "Demo" : "Unavailable"}
                </span>
              </div>
              {activity.map((item, index) => (
                <div key={item.txHash || index} className="flex items-center gap-5 py-5 border-b border-ink/10 group">
                  <span className="w-10 h-10 flex items-center justify-center border border-ink/15 text-brass-dark group-hover:border-brass/60 transition-normal">
                    <Icon name={item.icon} size={17} />
                  </span>
                  <div className="flex-1">
                    <p className="serif text-lg leading-none">{item.action}</p>
                    <p className="text-[11px] mt-2" style={{ color: "var(--text-tertiary)" }}>{item.time}</p>
                  </div>
                  {item.txHash && getExplorerUrl(item.txHash, CHAIN_ID) ? (
                    <a
                      href={getExplorerUrl(item.txHash, CHAIN_ID)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-normal hover:text-brass"
                      style={{ color: "var(--text-tertiary)" }}
                      aria-label="View transaction on explorer"
                    >
                      <Icon name="external" size={16} />
                    </a>
                  ) : (
                    <Icon name="chevronRight" size={16} style={{ color: "var(--text-tertiary)" }} />
                  )}
                </div>
              ))}
              <Link href="/credentials" className="inline-flex items-center gap-2 mt-7 text-xs uppercase tracking-[0.14em] border-b border-brass pb-1 text-brass-dark hover:text-ink transition-normal">
                View all activity <Icon name="arrowRight" size={14} />
              </Link>
            </div>

            <div className="animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
              <h2 className="display text-3xl border-b border-ink/15 pb-5 mb-8">Your profile</h2>
              <div className="flex items-center gap-5 mb-9">
                <span className="w-16 h-16 flex items-center justify-center bg-ink text-white text-2xl serif">V</span>
                <div>
                  <p className="serif text-3xl leading-none">{user?.displayName}</p>
                  <p className="text-[10px] uppercase tracking-[0.18em] mt-3" style={{ color: "var(--text-tertiary)" }}>{roleLabel}</p>
                </div>
              </div>
              <div className="space-y-0 border-t border-ink/15">
                {[
                  { label: "Wallet", value: `${user?.address?.slice(0, 8)}...${user?.address?.slice(-6)}` },
                  { label: "Role", value: roleLabel },
                  { label: "Status", value: "Active" },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between py-4 border-b border-ink/10">
                    <span className="text-[10px] uppercase tracking-[0.16em]" style={{ color: "var(--text-tertiary)" }}>{row.label}</span>
                    <span className="text-xs">{row.value}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3 mt-8">
                <Link href="/profile" className="btn-secondary !py-2.5 !px-5 !text-xs"><Icon name="user" size={14} /> Edit profile</Link>
                <button onClick={logout} className="btn-outline !py-2.5 !px-5 !text-xs" style={{ color: "var(--error)", borderColor: "rgba(163,78,72,.4)" }}><Icon name="logout" size={14} /> Logout</button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
