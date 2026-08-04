import { FilterChip, StatCard, Tag } from "./ui";
import { getCat } from "../data/catalogData";

export function Toasts({ items, onDismiss }) {
  return (
    <div
      aria-live="polite"
      aria-relevant="additions"
      style={{
        position:"fixed",
        top:18,
        right:18,
        zIndex:1200,
        display:"flex",
        flexDirection:"column",
        gap:8,
        maxWidth:360,
      }}
    >
      {items.map((item) => (
        <div
          key={item.id}
          role={item.tone === "error" ? "alert" : "status"}
          className="surface-panel"
          style={{
            background:"rgba(15,23,42,.92)",
            color:"#e2e8f0",
            borderRadius:14,
            padding:"12px 14px",
            border:`1px solid ${item.tone === "error" ? "rgba(248,113,113,.75)" : "rgba(51,65,85,.85)"}`,
          }}
        >
          <div style={{ display:"flex", alignItems:"flex-start", gap:10 }}>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:12.5, fontWeight:700, marginBottom:item.detail ? 3 : 0 }}>
                {item.title}
              </div>
              {item.detail && (
                <div style={{ fontSize:11.5, lineHeight:1.45, color:"#94a3b8" }}>
                  {item.detail}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label={`Dismiss ${item.title}`}
              style={{
                background:"transparent",
                border:"none",
                color:"#64748b",
                cursor:"pointer",
                fontSize:15,
                lineHeight:1,
                padding:0,
              }}
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function StorageNotice({ error, onRetry }) {
  if (!error) return null;

  return (
    <div
      role="alert"
      style={{
        position:"fixed",
        left:"50%",
        bottom:18,
        transform:"translateX(-50%)",
        zIndex:1100,
        width:"min(560px, calc(100vw - 32px))",
        display:"flex",
        alignItems:"center",
        justifyContent:"space-between",
        gap:14,
        padding:"12px 14px",
        borderRadius:14,
        background:"#fff7ed",
        color:"#9a3412",
        border:"1px solid #fdba74",
        boxShadow:"0 16px 40px rgba(124,45,18,.18)",
      }}
    >
      <span style={{ fontSize:12.5, lineHeight:1.5 }}>
        Local storage is unavailable. Changes will not appear as saved until the connection is restored.
      </span>
      <button type="button" className="secondary-action" onClick={onRetry}>
        Retry
      </button>
    </div>
  );
}

export function EmptyState({ tab, hasFilters, onClearFilters, onAdd }) {
  return (
    <div className="surface-panel" style={{ textAlign:"center", padding:"56px 28px", borderRadius:24 }}>
      <div
        style={{
          width:68,
          height:68,
          margin:"0 auto 16px",
          borderRadius:"50%",
          display:"grid",
          placeItems:"center",
          background:"linear-gradient(135deg, rgba(37,99,235,.14), rgba(14,165,233,.14))",
          color:"#1d4ed8",
          fontSize:28,
        }}
      >
        {tab === "mine" ? "⊕" : tab === "starred" ? "☆" : "⌕"}
      </div>
      <p style={{ fontSize:20, fontWeight:700, color:"#0f172a", margin:"0 0 8px" }}>
        {tab === "mine" ? "No custom scripts yet" : tab === "starred" ? "No favorites yet" : "No scripts match"}
      </p>
      <p style={{ fontSize:14, color:"#64748b", margin:"0 0 18px", lineHeight:1.6 }}>
        {tab === "mine"
          ? "Build out your own catalogue one snippet at a time and keep it saved locally on this device."
          : tab === "starred"
            ? "Star the scripts you reach for most often and they’ll show up here."
            : "Try a broader search term or clear one of the active filters."}
      </p>
      <div style={{ display:"flex", justifyContent:"center", gap:10, flexWrap:"wrap" }}>
        {hasFilters && (
          <button type="button" className="secondary-action" onClick={onClearFilters}>
            Clear filters
          </button>
        )}
        {tab === "mine" && (
          <button type="button" className="primary-action" onClick={onAdd}>
            Add Script
          </button>
        )}
      </div>
    </div>
  );
}

export function CatalogSidebar({
  isCompact,
  allScriptsCount,
  userScriptsCount,
  favoritesCount,
  tab,
  onSelectTab,
  catsOpen,
  onToggleCatsOpen,
  allCats,
  activeCat,
  onToggleCategory,
  catCounts,
  allTags,
  activeTag,
  onToggleTag,
  onExport,
  onImport,
  canExport,
  isDesktop,
}) {
  const quickViews = [
    { key:"all", icon:"⊞", label:"All Scripts", count:allScriptsCount },
    { key:"mine", icon:"⊕", label:"My Scripts", count:userScriptsCount },
    { key:"starred", icon:"★", label:"Favorites", count:favoritesCount },
  ];

  return (
    <aside
      className="catalog-sidebar catalog-scroll"
      style={{
        width:isCompact ? "100%" : 290,
        minWidth:isCompact ? "100%" : 290,
        maxHeight:isCompact ? 340 : "100%",
        flexShrink:0,
      }}
    >
      <div style={{ padding:"22px 18px 16px" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <span
            style={{
              fontFamily:"'SFMono-Regular','Cascadia Code','Menlo',monospace",
              fontSize:12,
              fontWeight:800,
              background:"linear-gradient(135deg,#2563eb,#38bdf8)",
              color:"#eff6ff",
              padding:"6px 9px",
              borderRadius:10,
              boxShadow:"0 12px 24px rgba(37,99,235,.2)",
            }}
          >
            PS
          </span>
          <div>
            <p style={{ fontSize:15, fontWeight:700, color:"#f8fafc", margin:0, lineHeight:1.1 }}>
              PowerShell Catalogue
            </p>
            <p style={{ fontSize:11.5, color:"#8ba0bf", margin:"4px 0 0" }}>
              Local-first snippet workspace
            </p>
          </div>
        </div>

        <div
          style={{
            marginTop:16,
            padding:"12px 13px",
            borderRadius:16,
            background:"rgba(148,163,184,.08)",
            border:"1px solid rgba(71,85,105,.35)",
          }}
        >
          <div style={{ fontSize:11, fontWeight:700, color:"#dbeafe", letterSpacing:".08em", textTransform:"uppercase" }}>
            {isDesktop ? "Desktop Storage" : "Browser Storage"}
          </div>
          <div style={{ fontSize:12.5, lineHeight:1.55, color:"#9fb2ca", marginTop:6 }}>
            Your custom scripts stay on this device until you export them to JSON. They are saved as plaintext; do not include passwords, tokens, or credentials.
          </div>
        </div>
      </div>

      <div style={{ padding:"0 10px 8px" }}>
        <div style={{ fontSize:10.5, fontWeight:700, color:"#6f84a6", letterSpacing:".1em", textTransform:"uppercase", padding:"0 10px 8px" }}>
          Quick Views
        </div>
        {quickViews.map(({ key, icon, label, count }) => {
          const active = tab === key && !activeCat;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectTab(key)}
              aria-pressed={tab === key}
              style={{
                display:"flex",
                alignItems:"center",
                justifyContent:"space-between",
                width:"100%",
                padding:"9px 11px",
                borderRadius:12,
                border:"1px solid",
                borderColor:active ? "rgba(96,165,250,.35)" : "transparent",
                cursor:"pointer",
                textAlign:"left",
                marginBottom:4,
                background:active ? "linear-gradient(135deg, rgba(37,99,235,.28), rgba(56,189,248,.14))" : "transparent",
                color:active ? "#eff6ff" : "#9fb2ca",
              }}
            >
              <span style={{ display:"flex", alignItems:"center", gap:8 }}>
                <span style={{ fontSize:13, width:16, textAlign:"center" }}>{icon}</span>
                <span style={{ fontSize:13 }}>{label}</span>
              </span>
              <span
                style={{
                  fontSize:11,
                  padding:"2px 7px",
                  borderRadius:999,
                  background:active ? "rgba(255,255,255,.12)" : "rgba(148,163,184,.08)",
                  color:active ? "#dbeafe" : "#6f84a6",
                }}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div style={{ height:1, background:"rgba(51,65,85,.8)", margin:"6px 18px 10px" }} />

      <div style={{ padding:"0 10px", flex:1, overflowY:"auto" }} className="catalog-scroll">
        <button
          type="button"
          onClick={onToggleCatsOpen}
          aria-expanded={catsOpen}
          style={{
            width:"100%",
            background:"transparent",
            border:"none",
            cursor:"pointer",
            textAlign:"left",
            padding:"0 10px 8px",
            color:"#6f84a6",
            fontSize:10.5,
            fontWeight:700,
            letterSpacing:".1em",
            textTransform:"uppercase",
          }}
        >
          Categories {catsOpen ? "▲" : "▼"}
        </button>

        {catsOpen && allCats.map((cat) => {
          const meta = getCat(cat);
          const active = activeCat === cat;

          return (
            <button
              key={cat}
              type="button"
              onClick={() => onToggleCategory(cat)}
              style={{
                display:"flex",
                alignItems:"center",
                justifyContent:"space-between",
                width:"100%",
                padding:"7px 10px",
                borderRadius:10,
                border:"1px solid",
                borderColor:active ? "rgba(148,163,184,.16)" : "transparent",
                cursor:"pointer",
                textAlign:"left",
                marginBottom:3,
                background:active ? "rgba(255,255,255,.08)" : "transparent",
                color:active ? "#f8fafc" : "#8ba0bf",
              }}
            >
              <span style={{ display:"flex", alignItems:"center", gap:8 }}>
                <span style={{ width:8, height:8, borderRadius:"50%", background:meta.dot, flexShrink:0 }} />
                <span style={{ fontSize:12.5 }}>{cat}</span>
              </span>
              <span style={{ fontSize:10.5, color:active ? "#dbeafe" : "#62748e" }}>
                {catCounts[cat] || 0}
              </span>
            </button>
          );
        })}

        <div style={{ padding:"12px 10px 0" }}>
          <div style={{ fontSize:10.5, fontWeight:700, color:"#6f84a6", letterSpacing:".1em", textTransform:"uppercase", marginBottom:8 }}>
            Quick Tags
          </div>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
            {allTags.slice(0, 24).map((tag) => (
              <Tag key={tag} label={tag} active={activeTag === tag} onClick={() => onToggleTag(tag)} />
            ))}
          </div>
        </div>
      </div>

      <div style={{ padding:"14px 14px 16px", borderTop:"1px solid rgba(51,65,85,.8)" }}>
        <button type="button" className="sidebar-action" onClick={onExport} disabled={!canExport}>
          ↑ Export my scripts
        </button>
        {isDesktop ? (
          <button type="button" className="sidebar-action" onClick={() => onImport()}>
            ↓ Import JSON
          </button>
        ) : (
          <label className="sidebar-action sidebar-action-file">
            <span>↓ Import JSON</span>
            <input
              type="file"
              accept=".json"
              style={{ display:"none" }}
              onChange={async (event) => {
                const file = event.target.files?.[0];
                await onImport(file);
                event.target.value = "";
              }}
            />
          </label>
        )}
      </div>
    </aside>
  );
}

export function CatalogToolbar({
  isCompact,
  search,
  onSearchChange,
  sort,
  onSortChange,
  sortOptions,
  resultCount,
  onAdd,
  totalScripts,
  userCount,
  favoriteCount,
  hasFilters,
  activeCat,
  activeTag,
  onClearCategory,
  onClearTag,
  onClearSearch,
  onClearFilters,
}) {
  return (
    <>
      <div className="surface-panel" style={{ margin:"18px 18px 12px", padding:18, borderRadius:24 }}>
        <div style={{ display:"flex", justifyContent:"space-between", gap:16, flexWrap:"wrap", alignItems:"flex-start" }}>
          <div style={{ maxWidth:620 }}>
            <div className="panel-eyebrow">Curated and Custom Snippets</div>
            <h1 style={{ fontSize:isCompact ? 28 : 34, lineHeight:1.05, margin:"8px 0 10px", color:"#0f172a" }}>
              Find the right PowerShell snippet fast
            </h1>
            <p style={{ fontSize:14.5, lineHeight:1.65, color:"#64748b", margin:0 }}>
              Search by cmdlet, module, environment, or notes, then copy and export the scripts you actually reuse.
            </p>
          </div>

          <button type="button" className="primary-action" onClick={onAdd}>
            + Add Script
          </button>
        </div>

        <div
          style={{
            display:"grid",
            gridTemplateColumns:isCompact ? "1fr" : "repeat(3, minmax(0, 1fr))",
            gap:12,
            marginTop:18,
          }}
        >
          <StatCard
            label="Visible Results"
            value={resultCount}
            detail={hasFilters ? "Filtered view of your catalogue" : `${totalScripts} total scripts available`}
            accent="blue"
          />
          <StatCard
            label="Custom Scripts"
            value={userCount}
            detail="Saved locally on this device"
            accent="emerald"
          />
          <StatCard
            label="Favorites"
            value={favoriteCount}
            detail={favoriteCount ? "Pinned for quick access" : "Star scripts to pin them here"}
            accent="amber"
          />
        </div>

        <div
          style={{
            display:"flex",
            alignItems:isCompact ? "stretch" : "center",
            gap:12,
            flexWrap:"wrap",
            marginTop:18,
          }}
        >
          <div style={{ flex:"1 1 340px", position:"relative" }}>
            <span
              style={{
                position:"absolute",
                left:12,
                top:"50%",
                transform:"translateY(-50%)",
                fontSize:13,
                color:"#94a3b8",
                pointerEvents:"none",
              }}
            >
              ⌕
            </span>
            <input
              aria-label="Search scripts"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search title, cmdlet, module, or notes…"
              className="soft-input"
              style={{ paddingLeft:32 }}
            />
          </div>

          <select aria-label="Sort scripts" value={sort} onChange={(event) => onSortChange(event.target.value)} className="soft-input" style={{ width:isCompact ? "100%" : 210 }}>
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <div
            aria-live="polite"
            style={{
              fontSize:12.5,
              color:"#64748b",
              padding:"10px 12px",
              borderRadius:12,
              background:"rgba(241,245,249,.85)",
              border:"1px solid rgba(226,232,240,.9)",
              minWidth:isCompact ? "100%" : "auto",
              textAlign:"center",
            }}
          >
            {resultCount} result{resultCount !== 1 ? "s" : ""}
          </div>
        </div>
      </div>

      {hasFilters && (
        <div
          className="surface-panel"
          style={{
            margin:"0 18px 12px",
            padding:"10px 14px",
            borderRadius:18,
            display:"flex",
            alignItems:"center",
            gap:8,
            flexWrap:"wrap",
          }}
        >
          <span style={{ fontSize:11.5, color:"#64748b", fontWeight:700, letterSpacing:".06em", textTransform:"uppercase" }}>
            Active Filters
          </span>
          {activeCat && <FilterChip label={activeCat} onClick={onClearCategory} tone="accent" />}
          {activeTag && <FilterChip label={`#${activeTag}`} onClick={onClearTag} />}
          {search && <FilterChip label={`"${search}"`} onClick={onClearSearch} />}
          <button type="button" className="ghost-action" style={{ marginLeft:"auto" }} onClick={onClearFilters}>
            Clear all
          </button>
        </div>
      )}
    </>
  );
}
