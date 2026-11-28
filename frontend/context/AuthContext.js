/**
 * VeriChain Authentication Context
 * Manages wallet-based authentication with role-based access
 * 
 * DEMO MODE: For hackathon judging - allows testing all features
 * without requiring blockchain authorization
 */

import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { ethers } from "ethers";
import Icon from "../components/Icon";
import { checkInstitutionStatus, CONTRACT_ADDRESS, CHAIN_ID } from "../utils/contract";

// User roles
export const ROLES = {
  ADMIN: "admin",
  INSTITUTION: "institution",
  HOLDER: "holder",
  GUEST: "guest",
};

// Auth context
const AuthContext = createContext(null);

// Local storage keys
const STORAGE_KEYS = {
  USER: "verichain_user",
  REMEMBER: "verichain_remember",
  DEMO_MODE: "verichain_demo_mode",
};

// Demo mode - for hackathon judging
const DEMO_MODE_ENABLED = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

// Demo identities are fixed and known; a forged `isDemo` entry with an
// arbitrary address must never be trusted as a privileged demo session.
const DEMO_ADDRESSES = {
  admin: '0xDEMO000000000000000000000000000000ADMIN',
  institution: '0xDEMO00000000000000000000000000INSTITUTE',
  holder: '0xDEMO0000000000000000000000000000HOLDER',
};
const DEMO_ROLE_BY_ADDRESS = Object.fromEntries(
  Object.entries(DEMO_ADDRESSES).map(([role, address]) => [address.toLowerCase(), role])
);
const isKnownDemoAddress = (address) =>
  Boolean(address && DEMO_ROLE_BY_ADDRESS[String(address).toLowerCase()]);

/**
 * Derive authority from on-chain state only. Caller-supplied roles are never
 * trusted. Any failure degrades to the least-privileged role with
 * `roleVerified:false`, which blocks every privileged gate.
 */
async function resolveOnChainRole(address) {
  const fallback = {
    role: ROLES.HOLDER, verified: false,
    isOwner: false, isInstitution: false, error: null,
  };

  if (!address || !ethers.isAddress(address)) {
    return { ...fallback, error: "Invalid wallet address" };
  }
  if (!CONTRACT_ADDRESS || !ethers.isAddress(CONTRACT_ADDRESS)) {
    return { ...fallback, error: "Contract address is not configured" };
  }

  try {
    const status = await checkInstitutionStatus(address, CONTRACT_ADDRESS, CHAIN_ID);
    if (!status.success) return { ...fallback, error: status.error || "Role lookup failed" };

    const isOwner = Boolean(status.isOwner);
    const isInstitution = Boolean(status.isAuthorized);
    return {
      role: isOwner ? ROLES.ADMIN : isInstitution ? ROLES.INSTITUTION : ROLES.HOLDER,
      verified: true,
      isOwner,
      isInstitution,
      error: null,
    };
  } catch (err) {
    return { ...fallback, error: err?.message || "Role lookup failed" };
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [roleError, setRoleError] = useState("");
  const [demoMode, setDemoMode] = useState(false);
  const userRef = useRef(null);

  useEffect(() => { userRef.current = user; }, [user]);

  // Initialize from local storage
  useEffect(() => {
    const initAuth = async () => {
      try {
        // Check for demo mode
        const demoEnabled =
          localStorage.getItem(STORAGE_KEYS.DEMO_MODE) === 'true' || DEMO_MODE_ENABLED;
        if (demoEnabled) setDemoMode(true);

        const stored = localStorage.getItem(STORAGE_KEYS.USER);
        if (!stored) return;
        const userData = JSON.parse(stored);

        // Demo sessions are simulated by design, but only when demo mode is
        // genuinely enabled and the identity is one of our known demo wallets.
        if (userData.isDemo) {
          if (demoEnabled && isKnownDemoAddress(userData.address)) {
            const demoUser = {
              ...userData,
              role: DEMO_ROLE_BY_ADDRESS[userData.address.toLowerCase()],
              roleVerified: true,
            };
            userRef.current = demoUser;
            setUser(demoUser);
            return;
          }
          localStorage.removeItem(STORAGE_KEYS.USER);
          localStorage.removeItem(STORAGE_KEYS.REMEMBER);
          return;
        }

        // Real users: wallet must still be connected, and the role must be
        // re-derived from chain state on every restore.
        const accounts = window.ethereum
          ? await window.ethereum.request({ method: "eth_accounts" })
          : [];
        if (!accounts.length ||
            accounts[0].toLowerCase() !== String(userData.address || "").toLowerCase()) {
          localStorage.removeItem(STORAGE_KEYS.USER);
          localStorage.removeItem(STORAGE_KEYS.REMEMBER);
          return;
        }

        const resolved = await resolveOnChainRole(userData.address);
        const restored = {
          ...userData,
          role: resolved.role,
          roleVerified: resolved.verified,
          roleCheckedAt: Date.now(),
          roleError: resolved.error,
          isOwner: resolved.isOwner,
        };
        userRef.current = restored;
        setUser(restored);
        setRoleError(resolved.verified ? "" : "Stored role could not be verified on-chain; privileged actions are disabled.");
        if (localStorage.getItem(STORAGE_KEYS.REMEMBER) === "true") {
          localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(restored));
        }
      } catch (err) {
        console.error("Auth init error:", err);
        localStorage.removeItem(STORAGE_KEYS.USER);
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    // Listen for account changes (only remove our own listener on cleanup)
    const handleAccountsChanged = () => logout();
    if (window.ethereum) {
      window.ethereum.on("accountsChanged", handleAccountsChanged);
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      }
    };
  }, []);

  // Connect wallet and authenticate.
  // NOTE: `role` is kept only for backwards compatibility and is never trusted.
  const login = useCallback(async (role, rememberMe = false) => {
    setError("");
    setLoading(true);

    try {
      if (!window.ethereum) {
        throw new Error("Please install MetaMask to continue");
      }

      // Request account access
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      if (accounts.length === 0) {
        throw new Error("No accounts found");
      }

      const address = accounts[0];
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      // Create authentication message
      const timestamp = Date.now();
      const message = [
        "🔐 VeriChain Authentication",
        "",
        `Address: ${address}`,
        `Network: ${CHAIN_ID}`,
        `Timestamp: ${timestamp}`,
        "",
        "Sign this message to authenticate.",
      ].join("\n");

      // Request signature
      const signature = await signer.signMessage(message);

      // Verify signature
      const recoveredAddress = ethers.verifyMessage(message, signature);
      
      if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
        throw new Error("Signature verification failed");
      }

      // Authority comes from the chain, not from the role selected in the UI.
      const resolved = await resolveOnChainRole(address);
      const userData = {
        address,
        role: resolved.role,
        roleVerified: resolved.verified,
        roleCheckedAt: Date.now(),
        roleError: resolved.error,
        isOwner: resolved.isOwner,
        signature,
        timestamp,
        displayName: `${address.slice(0, 6)}...${address.slice(-4)}`,
      };

      userRef.current = userData;
      setUser(userData);
      setRoleError(resolved.verified ? "" : "Role could not be verified on-chain; privileged actions are disabled.");

      // Save to local storage if remember me
      if (rememberMe) {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
        localStorage.setItem(STORAGE_KEYS.REMEMBER, "true");
      }

      return userData;
    } catch (err) {
      console.error("Login error:", err);
      
      if (err.code === 4001) {
        setError("You rejected the signature request");
      } else if (err.code === -32002) {
        setError("Please check MetaMask for pending request");
      } else {
        setError(err.message || "Login failed");
      }
      
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Logout
  const logout = useCallback(() => {
    setUser(null);
    // Clear the demo flag too — otherwise logging out leaves the next login
    // page in demo mode with every role unlocked, which looks like a session
    // that "came back" by itself.
    setDemoMode(false);
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.REMEMBER);
    localStorage.removeItem(STORAGE_KEYS.DEMO_MODE);
  }, []);

  /** Re-read on-chain authority for the current real user before privileged actions. */
  const refreshUserRole = useCallback(async () => {
    const current = userRef.current;
    if (!current) return null;
    if (current.isDemo) return current;
    const resolved = await resolveOnChainRole(current.address);
    const next = {
      ...current,
      role: resolved.role,
      roleVerified: resolved.verified,
      roleCheckedAt: Date.now(),
      roleError: resolved.error,
      isOwner: resolved.isOwner,
    };
    userRef.current = next;
    setUser(next);
    setRoleError(resolved.verified ? "" : "Role could not be verified on-chain; privileged actions are disabled.");
    if (localStorage.getItem(STORAGE_KEYS.REMEMBER) === "true") {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(next));
    }
    return next;
  }, []);

  // Enable/disable demo mode
  const toggleDemoMode = useCallback((enabled) => {
    setDemoMode(enabled);
    if (enabled) {
      localStorage.setItem(STORAGE_KEYS.DEMO_MODE, 'true');
    } else {
      localStorage.removeItem(STORAGE_KEYS.DEMO_MODE);
      // If user is in demo mode, log them out
      if (user?.isDemo) {
        logout();
      }
    }
  }, [user, logout]);

  // Demo login - no wallet required
  const demoLogin = useCallback(async (role) => {
    setError("");
    setLoading(true);

    try {
      const demoNames = {
        admin: '🎭 Demo Admin',
        institution: '🏫 Demo University',
        holder: '🎓 Demo Student',
      };

      const address = DEMO_ADDRESSES[role] || DEMO_ADDRESSES.holder;
      const demoRole = DEMO_ROLE_BY_ADDRESS[address.toLowerCase()];

      const userData = {
        address,
        role: demoRole,
        roleVerified: true, // demo authority is simulated by design
        isDemo: true,
        timestamp: Date.now(),
        displayName: demoNames[demoRole] || 'Demo User',
      };

      userRef.current = userData;
      setUser(userData);
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
      
      return userData;
    } catch (err) {
      console.error("Demo login error:", err);
      setError(err.message || "Demo login failed");
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Check if user has specific role
  const hasRole = useCallback((requiredRole) => {
    if (!user) return false;
    if (requiredRole === ROLES.GUEST) return true;
    // Privileged roles require a demo session or a freshly chain-verified role.
    const trusted = user.isDemo === true || user.roleVerified === true;
    if (!trusted) return false;
    if (user.role === ROLES.ADMIN) return true; // Admin has all roles
    return user.role === requiredRole;
  }, [user]);

  // Check if authenticated
  const isAuthenticated = !!user;
  
  // Computed role checks
  const isAdmin = hasRole(ROLES.ADMIN);
  const isInstitution = hasRole(ROLES.INSTITUTION); // admins retain the wildcard
  const trustedRole = user && (user.isDemo || user.roleVerified) ? user.role : null;
  const isHolder = trustedRole === ROLES.HOLDER;

  const value = {
    user,
    loading,
    error,
    roleError,
    login,
    logout,
    hasRole,
    refreshUserRole,
    isAuthenticated,
    isAdmin,
    isInstitution,
    isHolder,
    ROLES,
    // Demo mode
    demoMode,
    toggleDemoMode,
    demoLogin,
    isDemoUser: user?.isDemo || false,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook to use auth context
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

// HOC for protected routes
export function withAuth(Component, requiredRole = null) {
  return function ProtectedRoute(props) {
    const { user, loading, hasRole } = useAuth();

    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center animated-bg">
          <div className="glass-card p-8">
            <div className="loading-spinner mx-auto"></div>
            <p className="text-sm mt-4" style={{ color: "var(--text-secondary)" }}>Loading...</p>
          </div>
        </div>
      );
    }

    if (!user) {
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
      return null;
    }

    if (requiredRole && !hasRole(requiredRole)) {
      return (
        <div className="min-h-screen flex items-center justify-center animated-bg">
          <div className="glass-card p-10 text-center">
            <Icon name="lock" size={30} className="mx-auto mb-5 text-brass-dark" />
            <h1 className="display text-3xl mb-3">Access denied</h1>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>You don't have permission to access this page.</p>
          </div>
        </div>
      );
    }

    return <Component {...props} />;
  };
}

export default AuthContext;
