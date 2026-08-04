import { getCat } from "../data/catalogData";

export function CatBadge({ cat }) {
  const meta = getCat(cat);

  return (
    <span
      style={{
        fontSize:11,
        padding:"3px 8px",
        borderRadius:999,
        background:meta.badge,
        color:meta.text,
        fontWeight:600,
        whiteSpace:"nowrap",
      }}
    >
      {cat}
    </span>
  );
}

export function Tag({ label, onClick, active }) {
  return (
    <button type="button" className={`pill-tag ${active ? "pill-tag-active" : ""}`} onClick={onClick} aria-pressed={active}>
      #{label}
    </button>
  );
}

export function FilterChip({ label, onClick, tone = "default" }) {
  return (
    <button type="button" className={`filter-chip filter-chip-${tone}`} onClick={onClick} aria-label={`Remove ${label} filter`}>
      <span>{label}</span>
      <span aria-hidden="true">✕</span>
    </button>
  );
}

export function IconBtn({ title, onClick, children, danger }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`icon-btn ${danger ? "icon-btn-danger" : ""}`}
    >
      {children}
    </button>
  );
}

export function MetaRow({ label, value, tone = "default" }) {
  if (!value && value !== false) return null;

  const tones = {
    default: { bg:"#f8fafc", color:"#475569", border:"#e2e8f0" },
    safe: { bg:"#ecfdf5", color:"#15803d", border:"#bbf7d0" },
    caution: { bg:"#fffbeb", color:"#b45309", border:"#fde68a" },
    destructive: { bg:"#fef2f2", color:"#b91c1c", border:"#fecaca" },
  };

  const palette = tones[tone] || tones.default;

  return (
    <div style={{ display:"flex", gap:6, alignItems:"flex-start", flexWrap:"wrap" }}>
      <span
        style={{
          fontSize:10.5,
          color:"#64748b",
          textTransform:"uppercase",
          letterSpacing:".06em",
          fontWeight:700,
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontSize:11.5,
          padding:"2px 7px",
          borderRadius:999,
          background:palette.bg,
          color:palette.color,
          border:`1px solid ${palette.border}`,
        }}
      >
        {String(value)}
      </span>
    </div>
  );
}

export function StatCard({ label, value, detail, accent = "blue" }) {
  const accents = {
    blue: { line:"#2563eb", glow:"rgba(37,99,235,.15)" },
    emerald: { line:"#059669", glow:"rgba(5,150,105,.15)" },
    amber: { line:"#d97706", glow:"rgba(217,119,6,.15)" },
  };

  const palette = accents[accent] || accents.blue;

  return (
    <div
      className="stat-card"
      style={{
        borderTop:`3px solid ${palette.line}`,
        boxShadow:`inset 0 1px 0 rgba(255,255,255,.65), 0 12px 24px ${palette.glow}`,
      }}
    >
      <div style={{ fontSize:11, color:"#64748b", textTransform:"uppercase", letterSpacing:".08em", fontWeight:700 }}>
        {label}
      </div>
      <div style={{ fontSize:28, fontWeight:700, color:"#0f172a", marginTop:8, lineHeight:1 }}>
        {value}
      </div>
      {detail && (
        <div style={{ fontSize:12, color:"#64748b", marginTop:8, lineHeight:1.5 }}>
          {detail}
        </div>
      )}
    </div>
  );
}
