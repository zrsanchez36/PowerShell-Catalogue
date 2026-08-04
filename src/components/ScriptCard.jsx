import { useEffect, useState } from "react";
import { tokenizePowerShell } from "../lib/catalog";
import { CatBadge, IconBtn, MetaRow, Tag } from "./ui";

function CodeBlock({ code, output, onCopy }) {
  const [view, setView] = useState("script");
  const [expanded, setExpanded] = useState(false);

  const activeText = view === "script" ? code : output || "";
  const lines = activeText.split("\n");
  const limit = 9;
  const needsClip = lines.length > limit;
  const shown = !expanded && needsClip ? lines.slice(0, limit).join("\n") : activeText;

  useEffect(() => {
    setExpanded(false);
  }, [view, code, output]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(activeText);
      onCopy?.(view);
    } catch {}
  };

  const tabStyle = (active) => ({
    padding:"4px 11px",
    borderRadius:8,
    border:"none",
    background:active ? "rgba(255,255,255,.12)" : "transparent",
    color:active ? "#e2e8f0" : "#5f6e83",
    fontSize:11.5,
    cursor:"pointer",
    fontFamily:"inherit",
    fontWeight:active ? 600 : 500,
    letterSpacing:".01em",
  });

  return (
    <div style={{ background:"#0d1117", borderTop:"1px solid #161b22" }}>
      <div
        style={{
          display:"flex",
          alignItems:"center",
          justifyContent:"space-between",
          padding:"6px 10px",
          borderBottom:"1px solid #161b22",
        }}
      >
        <div style={{ display:"flex", gap:4 }}>
          <button type="button" onClick={() => setView("script")} style={tabStyle(view === "script")} aria-pressed={view === "script"}>
            Script
          </button>
          {output && (
            <button type="button" onClick={() => setView("output")} style={tabStyle(view === "output")} aria-pressed={view === "output"}>
              Output
            </button>
          )}
        </div>
        <button type="button" className="ghost-code-action" onClick={copy}>
          Copy {view}
        </button>
      </div>

      <div style={{ padding:"12px 14px 10px" }}>
        {view === "script" ? (
          <>
            <pre
              style={{
                margin:0,
                fontSize:12,
                lineHeight:1.7,
                fontFamily:"'SFMono-Regular','Cascadia Code','Menlo',monospace",
                whiteSpace:"pre",
                overflowX:"auto",
              }}
            >
              {tokenizePowerShell(shown).map((token, index) => (
                <span key={index} className={`ps-token-${token.type}`}>
                  {token.text}
                </span>
              ))}
            </pre>
            {needsClip && (
              <button type="button" className="ghost-code-action ghost-code-expand" onClick={() => setExpanded((value) => !value)}>
                {expanded ? "▲ collapse" : `▼ ${lines.length - limit} more lines`}
              </button>
            )}
          </>
        ) : (
          <>
            <pre
              style={{
                margin:0,
                fontSize:12,
                lineHeight:1.7,
                fontFamily:"'SFMono-Regular','Cascadia Code','Menlo',monospace",
                whiteSpace:"pre",
                overflowX:"auto",
                color:"#a3e635",
              }}
            >
              {shown}
            </pre>
            {needsClip && (
              <button type="button" className="ghost-code-action ghost-code-expand" onClick={() => setExpanded((value) => !value)}>
                {expanded ? "▲ collapse" : `▼ ${lines.length - limit} more lines`}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function ScriptCard({
  script,
  isFav,
  onFav,
  onEdit,
  onDelete,
  onTagClick,
  activeTag,
  onCopy,
}) {
  return (
    <article className="catalog-card">
      <div style={{ padding:"16px 16px 12px" }}>
        <div style={{ display:"flex", alignItems:"flex-start", gap:10 }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:"flex", alignItems:"center", gap:6, flexWrap:"wrap", marginBottom:8 }}>
              <CatBadge cat={script.cat} />
              {script.isUser && (
                <span
                  style={{
                    fontSize:10,
                    padding:"2px 7px",
                    borderRadius:999,
                    background:"#f0fdf4",
                    color:"#15803d",
                    border:"1px solid #bbf7d0",
                    fontWeight:700,
                  }}
                >
                  Custom
                </span>
              )}
              {script.requiresAdmin && (
                <span
                  style={{
                    fontSize:10,
                    padding:"2px 7px",
                    borderRadius:999,
                    background:"#fff7ed",
                    color:"#c2410c",
                    border:"1px solid #fdba74",
                    fontWeight:700,
                  }}
                >
                  Admin
                </span>
              )}
              {script.output && (
                <span
                  style={{
                    fontSize:10,
                    padding:"2px 7px",
                    borderRadius:999,
                    background:"#eff6ff",
                    color:"#2563eb",
                    border:"1px solid #bfdbfe",
                    fontWeight:700,
                  }}
                >
                  Sample Output
                </span>
              )}
            </div>

            <h3 style={{ fontSize:15, fontWeight:700, color:"#0f172a", margin:0, lineHeight:1.35 }}>
              {script.title}
            </h3>

            {script.desc && (
              <p style={{ fontSize:12.5, color:"#64748b", margin:"6px 0 0", lineHeight:1.65 }}>
                {script.desc}
              </p>
            )}
          </div>

          <div style={{ display:"flex", alignItems:"center", gap:5, flexShrink:0, paddingTop:2 }}>
            <IconBtn title={isFav ? "Remove from favorites" : "Add to favorites"} onClick={onFav}>
              <span style={{ color:isFav ? "#f59e0b" : "#94a3b8" }}>{isFav ? "★" : "☆"}</span>
            </IconBtn>
            {script.isUser && (
              <>
                <IconBtn title="Edit" onClick={onEdit}>✎</IconBtn>
                <IconBtn title="Delete" onClick={onDelete} danger>✕</IconBtn>
              </>
            )}
          </div>
        </div>

        {script.tags.length > 0 && (
          <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginTop:10 }}>
            {script.tags.map((tag) => (
              <Tag key={tag} label={tag} active={activeTag === tag} onClick={() => onTagClick(tag)} />
            ))}
          </div>
        )}

        {(script.prerequisites || script.modules || script.psVersion || script.environment || script.author || script.notes || script.safety) && (
          <div
            style={{
              display:"grid",
              gap:8,
              gridTemplateColumns:"repeat(auto-fit, minmax(170px, 1fr))",
              marginTop:12,
            }}
          >
            {script.psVersion && <MetaRow label="Tested on" value={script.psVersion} />}
            {script.environment && <MetaRow label="Environment" value={script.environment} />}
            {script.modules && <MetaRow label="Modules" value={script.modules} />}
            {script.prerequisites && <MetaRow label="Prereqs" value={script.prerequisites} />}
            {script.author && <MetaRow label="Author" value={script.author} />}
            {script.safety && <MetaRow label="Safety" value={script.safety} tone={script.safety} />}
          </div>
        )}

        {script.notes && (
          <div
            style={{
              fontSize:11.5,
              color:"#64748b",
              lineHeight:1.6,
              background:"#f8fafc",
              border:"1px solid #e2e8f0",
              borderRadius:12,
              padding:"10px 12px",
              marginTop:12,
            }}
          >
            <strong style={{ color:"#334155" }}>Notes:</strong> {script.notes}
          </div>
        )}

        {script.updatedAt && (
          <div style={{ fontSize:10.5, color:"#94a3b8", marginTop:10 }}>
            Updated {new Date(script.updatedAt).toLocaleString()}
          </div>
        )}
      </div>

      <CodeBlock code={script.code} output={script.output} onCopy={onCopy} />
    </article>
  );
}
