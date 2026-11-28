/**
 * Friendly fallback for server-side render errors.
 */
import Head from "next/head";
import Link from "next/link";
import Brand from "../components/Brand";

export default function CustomError({ statusCode }) {
  const title = statusCode === 404 ? "Page not found" : "Something went wrong";

  return (
    <>
      <Head><title>{title} — VeriChain</title></Head>
      <div className="animated-bg min-h-screen flex items-center justify-center px-6">
        <div className="glass-card p-10 md:p-14 max-w-lg text-center animate-fade-in-up">
          <div className="flex justify-center mb-7"><Brand size="md" /></div>
          <span className="eyebrow mb-5">Error {statusCode || "unknown"}</span>
          <h1 className="display text-4xl md:text-5xl mb-4">{title}.</h1>
          <p className="text-sm mb-8" style={{ color: "var(--text-secondary)" }}>
            Credentials remain safe on-chain. Reload the page or head back to a familiar place.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/dashboard" className="btn-primary">Go to dashboard</Link>
            <Link href="/" className="btn-secondary">Back to home</Link>
          </div>
        </div>
      </div>
    </>
  );
}

CustomError.getInitialProps = ({ res, err }) => ({
  statusCode: res ? res.statusCode : err ? err.statusCode : 404,
});
