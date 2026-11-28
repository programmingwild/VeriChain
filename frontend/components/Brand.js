/**
 * VeriChain Brand Mark — editorial monogram + serif wordmark.
 */
import Link from "next/link";

export default function Brand({
  href = "/",
  size = "md",
  showTagline = false,
  className = "",
  onClick,
}) {
  const sizes = {
    sm: { box: "w-8 h-8", letter: "text-[17px]", word: "text-[17px]" },
    md: { box: "w-10 h-10", letter: "text-xl", word: "text-xl" },
    lg: { box: "w-14 h-14", letter: "text-3xl", word: "text-3xl" },
  }[size] || {};

  const inner = (
    <span className={`inline-flex items-center gap-2.5 group ${className}`}>
      <span
        className={`${sizes.box} relative inline-flex items-center justify-center border border-ink transition-normal group-hover:bg-ink`}
        style={{ background: "transparent" }}
      >
        <span className={`serif ${sizes.letter} leading-none text-ink transition-normal group-hover:text-white`}>V</span>
        <span className="absolute -bottom-1 -right-1 w-1.5 h-1.5 bg-brass" />
      </span>
      <span className="flex flex-col leading-none">
        <span className={`serif ${sizes.word} tracking-tight text-ink`}>VeriChain</span>
        {showTagline && (
          <span className="text-[9px] tracking-[0.24em] uppercase mt-1.5" style={{ color: "var(--text-tertiary)" }}>
            Proof of Achievement
          </span>
        )}
      </span>
    </span>
  );

  if (!href) return inner;
  return <Link href={href} onClick={onClick} className="inline-flex">{inner}</Link>;
}
