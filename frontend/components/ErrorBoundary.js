/**
 * Last line of defence: a render error in one page must not produce a blank
 * screen. Shows a recoverable message instead of crashing the whole app.
 */
import { Component } from "react";
import Link from "next/link";
import Brand from "./Brand";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || "Unknown error" };
  }

  componentDidCatch(error, info) {
    if (typeof console !== "undefined") {
      console.error("VeriChain render error:", error, info?.componentStack);
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="animated-bg min-h-screen flex items-center justify-center px-6">
        <div className="glass-card p-8 md:p-12 max-w-lg text-center animate-fade-in-up">
          <div className="flex justify-center mb-7"><Brand size="md" /></div>
          <span className="eyebrow mb-5">Something went wrong</span>
          <h1 className="display text-4xl mb-4">This page couldn't be displayed.</h1>
          <p className="text-sm mb-3" style={{ color: "var(--text-secondary)" }}>
            Your credentials are safe on-chain. Try reloading, or return to the dashboard.
          </p>
          <p className="mono text-[11px] mb-8 break-all" style={{ color: "var(--text-tertiary)" }}>
            {this.state.message}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              className="btn-primary"
              onClick={() => this.setState({ hasError: false, message: "" })}
            >
              Try again
            </button>
            <Link href="/dashboard" className="btn-secondary">Go to dashboard</Link>
          </div>
        </div>
      </div>
    );
  }
}
