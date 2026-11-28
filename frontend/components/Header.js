/**
 * VeriChain Header — editorial paper navigation.
 */

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth, ROLES } from "../context/AuthContext";
import Brand from "./Brand";
import Icon from "./Icon";

export default function Header() {
  const router = useRouter();
  const { user, isAuthenticated, logout, hasRole, isDemoUser } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const isActive = (path) => router.pathname === path;

  const getNavLinks = () => {
    if (!isAuthenticated) return [{ href: "/login", label: "Sign in", icon: "lock" }];
    if (hasRole(ROLES.ADMIN)) {
      return [
        { href: "/dashboard", label: "Overview", icon: "chart" },
        { href: "/issue", label: "Issue", icon: "file" },
        { href: "/verify", label: "Verify", icon: "shieldCheck" },
        { href: "/admin/institutions", label: "Institutions", icon: "building" },
        { href: "/admin/analytics", label: "Analytics", icon: "bolt" },
      ];
    }
    if (hasRole(ROLES.INSTITUTION)) {
      return [
        { href: "/dashboard", label: "Overview", icon: "chart" },
        { href: "/issue", label: "Issue", icon: "file" },
        { href: "/issue-hybrid", label: "Private issue", icon: "lock" },
        { href: "/credentials/issued", label: "Issued", icon: "layers" },
        { href: "/verify", label: "Verify", icon: "shieldCheck" },
      ];
    }
    return [
      { href: "/dashboard", label: "Overview", icon: "chart" },
      { href: "/holder", label: "My credentials", icon: "graduation" },
      { href: "/verify", label: "Verify", icon: "shieldCheck" },
    ];
  };

  const navLinks = getNavLinks();
  const roleIcon = user?.role === ROLES.INSTITUTION ? "building" : user?.role === ROLES.ADMIN ? "settings" : "graduation";

  return (
    <header
      className="sticky top-0 z-50"
      style={{ background: "rgba(245,242,236,.92)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", borderBottom: "1px solid var(--border)" }}
    >
      <div className="max-w-7xl mx-auto px-5">
        <div className="flex items-center justify-between h-[70px]">
          <div className="flex items-center gap-4">
            <Brand size="sm" />
            {isDemoUser && <span className="hidden sm:inline-flex text-[9px] uppercase tracking-[0.18em] border border-brass/50 px-2 py-1 text-brass-dark">Demo</span>}
          </div>

          <nav className="hidden lg:flex items-center gap-3">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className={`nav-link ${isActive(link.href) ? "active" : ""}`}>
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                  className="flex items-center gap-3 px-3 py-2 border border-ink/15 transition-normal hover:border-brass/60"
                >
                  <span className="w-7 h-7 flex items-center justify-center bg-ink text-white"><Icon name={roleIcon} size={14} /></span>
                  <span className="hidden sm:block text-left">
                    <span className="block serif text-base leading-none">{user?.displayName}</span>
                    <span className="block text-[9px] uppercase tracking-[0.16em] mt-1" style={{ color: "var(--text-tertiary)" }}>{user?.role}</span>
                  </span>
                  <Icon name="chevronDown" size={14} className={`transition-normal ${profileMenuOpen ? "rotate-180" : ""}`} style={{ color: "var(--text-tertiary)" }} />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-card border border-ink/15 p-1.5 animate-fade-in-down" style={{ boxShadow: "var(--shadow-md)" }}>
                    <div className="px-3 py-3 mb-1 border-b border-ink/10">
                      <p className="serif text-lg leading-none">{user?.displayName}</p>
                      <p className="mono text-[10px] mt-2 break-all" style={{ color: "var(--text-tertiary)" }}>{user?.address?.slice(0, 12)}...{user?.address?.slice(-6)}</p>
                    </div>
                    {[
                      { href: "/dashboard", label: "Dashboard", icon: "chart" },
                      { href: "/profile", label: "Profile", icon: "user" },
                      { href: "/settings", label: "Settings", icon: "settings" },
                    ].map((item) => (
                      <Link key={item.href} href={item.href} onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 text-sm transition-normal hover:bg-ink/5" style={{ color: "var(--text-secondary)" }}>
                        <Icon name={item.icon} size={15} /> {item.label}
                      </Link>
                    ))}
                    <div className="hairline my-1.5" />
                    <button onClick={() => { setProfileMenuOpen(false); logout(); }} className="w-full flex items-center gap-3 px-3 py-2.5 text-sm transition-normal hover:bg-[rgba(163,78,72,.06)]" style={{ color: "var(--error)" }}>
                      <Icon name="logout" size={15} /> Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link href="/login" className="hidden sm:inline-block text-[11px] uppercase tracking-[0.14em] transition-normal hover:text-brass-dark" style={{ color: "var(--text-secondary)" }}>Sign in</Link>
                <Link href="/signup" className="btn-primary !px-4 !py-2 !text-[11px] !uppercase !tracking-[0.12em]">Get started</Link>
              </>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-9 h-9 flex items-center justify-center border border-ink/15 transition-normal hover:border-brass"
              aria-label="Toggle menu"
            >
              <Icon name={mobileMenuOpen ? "close" : "menu"} size={17} />
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden py-3 border-t border-ink/10 animate-fade-in-down">
            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href} onClick={() => setMobileMenuOpen(false)} className={`nav-link ${isActive(link.href) ? "active" : ""}`}>
                  <Icon name={link.icon} size={16} /> {link.label}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
