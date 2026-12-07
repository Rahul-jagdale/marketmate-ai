export function LogoMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#E76F51" />
      <path d="M8 23V10l8 8 8-8v13" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Logo({ size = 28, inverse = false }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} />
      <span className={`text-[15px] font-semibold tracking-tight ${inverse ? 'text-white' : 'text-ink'}`}>
        MarketMate<span className={`ml-1 rounded px-1 py-0.5 text-[10px] font-semibold ${inverse ? 'bg-white/10 text-[#FFD3C0]' : 'bg-accent-soft text-accent'}`}>AI</span>
      </span>
    </span>
  );
}
