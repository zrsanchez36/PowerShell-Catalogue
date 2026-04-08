import { useEffect, useMemo, useState } from "react";
import { SORT_OPTIONS } from "./data/catalogData";
import {
  buildBuiltinScripts,
  filterAndSortScripts,
  getColumnLayout,
  isDesktopApp,
  loadAppState,
  makeId,
  normalizeScript,
  nowIso,
  persistFavorites,
  persistScripts,
  readImportSource,
  saveExportPayload,
  scriptFingerprint,
} from "./lib/catalog";
import { CatalogSidebar, CatalogToolbar, EmptyState, Toasts } from "./components/CatalogChrome";
import ScriptCard from "./components/ScriptCard";
import { DeleteConfirm, ScriptModal } from "./components/ScriptModal";

export default function App() {
  const desktopShell = isDesktopApp();
  const [userScripts, setUserScripts] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [activeCat, setActiveCat] = useState(null);
  const [activeTag, setActiveTag] = useState(null);
  const [sort, setSort] = useState("title-asc");
  const [modal, setModal] = useState(null);
  const [delTarget, setDelTarget] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [catsOpen, setCatsOpen] = useState(true);
  const [width, setWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1400);

  const builtinScripts = useMemo(() => buildBuiltinScripts(), []);

  const pushToast = (title, detail = "") => {
    const id = makeId("toast");
    setToasts((current) => [...current, { id, title, detail }]);

    setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3200);
  };

  useEffect(() => {
    document.title = "PowerShell Catalogue";
  }, []);

  useEffect(() => {
    loadAppState().then(({ scripts, favorites: savedFavorites }) => {
      setUserScripts(scripts);
      setFavorites(savedFavorites);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);

    if (typeof window !== "undefined") {
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }

    return undefined;
  }, []);

  const allScripts = useMemo(
    () => [
      ...builtinScripts,
      ...userScripts.map((script) => ({ ...script, isUser:true })),
    ],
    [builtinScripts, userScripts]
  );

  const allCats = useMemo(
    () => [...new Set(allScripts.map((script) => script.cat))].sort(),
    [allScripts]
  );

  const allTags = useMemo(
    () => [...new Set(allScripts.flatMap((script) => script.tags))].sort((left, right) => left.localeCompare(right)),
    [allScripts]
  );

  const extraCats = useMemo(
    () => [...new Set(userScripts.map((script) => script.cat))].sort(),
    [userScripts]
  );

  const catCounts = useMemo(() => {
    const counts = {};
    allScripts.forEach((script) => {
      counts[script.cat] = (counts[script.cat] || 0) + 1;
    });
    return counts;
  }, [allScripts]);

  const filtered = useMemo(
    () => filterAndSortScripts({
      allScripts,
      tab,
      activeCat,
      activeTag,
      favorites,
      search,
      sort,
    }),
    [allScripts, tab, activeCat, activeTag, favorites, search, sort]
  );

  const saveUS = async (scripts) => {
    setUserScripts(scripts);
    await persistScripts(scripts);
  };

  const saveFavs = async (nextFavorites) => {
    setFavorites(nextFavorites);
    await persistFavorites(nextFavorites);
  };

  const toggleFav = async (id) => {
    const nextFavorites = favorites.includes(id)
      ? favorites.filter((favoriteId) => favoriteId !== id)
      : [...favorites, id];

    await saveFavs(nextFavorites);
    pushToast(
      favorites.includes(id) ? "Removed from favorites" : "Added to favorites",
      allScripts.find((script) => script.id === id)?.title || ""
    );
  };

  const handleSave = async (data) => {
    if (modal.mode === "add") {
      const nextScripts = [
        ...userScripts,
        normalizeScript(
          {
            ...data,
            id: makeId("u"),
            isUser:true,
            createdAt: nowIso(),
            updatedAt: nowIso(),
          },
          { isUser:true }
        ).script,
      ];

      await saveUS(nextScripts);
      pushToast("Script added", data.title);
    } else {
      const nextScripts = userScripts.map((script) => (
        script.id === modal.script.id
          ? { ...script, ...data, updatedAt: nowIso() }
          : script
      ));

      await saveUS(nextScripts);
      pushToast("Script updated", data.title);
    }

    setModal(null);
  };

  const handleDelete = async () => {
    const nextScripts = userScripts.filter((script) => script.id !== delTarget.id);
    const nextFavorites = favorites.filter((favoriteId) => favoriteId !== delTarget.id);

    await saveUS(nextScripts);
    await saveFavs(nextFavorites);
    pushToast("Script deleted", delTarget.title);
    setDelTarget(null);
  };

  const clearFilters = () => {
    setSearch("");
    setActiveCat(null);
    setActiveTag(null);
  };

  const selectTab = (nextTab) => {
    setTab(nextTab);
    setActiveCat(null);
    setActiveTag(null);
  };

  const toggleCategory = (category) => {
    setActiveCat((current) => current === category ? null : category);
  };

  const toggleTag = (tag) => {
    setActiveTag((current) => current === tag ? null : tag);
  };

  const exportScripts = () => {
    if (!userScripts.length) return;

    saveExportPayload(userScripts)
      .then((result) => {
        if (result.status === "saved") {
          pushToast("Export complete", `${result.count} custom scripts saved to JSON.`);
        }
      })
      .catch(() => {
        pushToast("Export failed", "The JSON file could not be written.");
      });
  };

  const importScripts = async (file) => {
    const text = await readImportSource(file).catch(() => {
      pushToast("Import failed", "The selected file could not be read.");
      return null;
    });

    if (!text) return;
    let parsed;

    try {
      parsed = JSON.parse(text);
    } catch {
      pushToast("Import failed", "That file is not valid JSON.");
      return;
    }

    if (!Array.isArray(parsed)) {
      pushToast("Import failed", "JSON must contain an array of script objects.");
      return;
    }

    const existingFingerprints = new Set(userScripts.map(scriptFingerprint));
    const existingIds = new Set(userScripts.map((script) => script.id));

    let imported = 0;
    let skipped = 0;
    let invalid = 0;

    const normalized = [];

    for (const item of parsed) {
      const result = normalizeScript(item, { isUser:true, idPrefix:"u" });

      if (!result.valid) {
        invalid += 1;
        continue;
      }

      const fingerprint = scriptFingerprint(result.script);

      if (existingFingerprints.has(fingerprint)) {
        skipped += 1;
        continue;
      }

      if (existingIds.has(result.script.id)) {
        result.script.id = makeId("u");
      }

      result.script.updatedAt = result.script.updatedAt || nowIso();
      result.script.createdAt = result.script.createdAt || result.script.updatedAt;

      normalized.push(result.script);
      existingIds.add(result.script.id);
      existingFingerprints.add(fingerprint);
      imported += 1;
    }

    if (!normalized.length) {
      pushToast(
        "No scripts imported",
        invalid ? `${invalid} invalid item(s) found and skipped.` : "Everything in that file already exists in your catalogue."
      );
      return;
    }

    await saveUS([...userScripts, ...normalized]);
    pushToast("Import complete", `${imported} imported • ${skipped} duplicate • ${invalid} invalid`);
  };

  const isCompact = width < 980;
  const hasFilters = Boolean(activeCat || activeTag || search);
  const columns = getColumnLayout(width);

  if (loading) {
    return (
      <div className="app-loading-shell">
        <div className="app-loading-card surface-panel">
          <div className="panel-eyebrow">PowerShell Catalogue</div>
          <div style={{ fontSize:24, fontWeight:700, color:"#0f172a", marginTop:8 }}>
            Loading your workspace…
          </div>
          <div style={{ fontSize:14, color:"#64748b", marginTop:8 }}>
            Pulling custom scripts and favorites from {desktopShell ? "local app storage" : "local storage"}.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-page">
      <Toasts items={toasts} onDismiss={(id) => setToasts((current) => current.filter((toast) => toast.id !== id))} />

      <div
        style={{
          padding:isCompact ? 0 : 18,
          minHeight:"100vh",
        }}
      >
        <div
          className="app-shell"
          style={{
            display:"flex",
            flexDirection:isCompact ? "column" : "row",
            gap:isCompact ? 0 : 18,
            minHeight:isCompact ? "100dvh" : "calc(100dvh - 36px)",
            height:isCompact ? "100dvh" : "calc(100dvh - 36px)",
          }}
        >
          <CatalogSidebar
            isCompact={isCompact}
            allScriptsCount={allScripts.length}
            userScriptsCount={userScripts.length}
            favoritesCount={favorites.length}
            tab={tab}
            onSelectTab={selectTab}
            catsOpen={catsOpen}
            onToggleCatsOpen={() => setCatsOpen((current) => !current)}
            allCats={allCats}
            activeCat={activeCat}
            onToggleCategory={toggleCategory}
            catCounts={catCounts}
            allTags={allTags}
            activeTag={activeTag}
            onToggleTag={toggleTag}
            onExport={exportScripts}
            onImport={importScripts}
            canExport={Boolean(userScripts.length)}
            isDesktop={desktopShell}
          />

          <main
            className="catalog-main surface-panel"
            style={{
              borderRadius:isCompact ? 0 : 28,
            }}
          >
            <div className="catalog-main-scroll catalog-scroll">
              <CatalogToolbar
                isCompact={isCompact}
                search={search}
                onSearchChange={setSearch}
                sort={sort}
                onSortChange={setSort}
                sortOptions={SORT_OPTIONS}
                resultCount={filtered.length}
                onAdd={() => setModal({ mode:"add" })}
                totalScripts={allScripts.length}
                userCount={userScripts.length}
                favoriteCount={favorites.length}
                hasFilters={hasFilters}
                activeCat={activeCat}
                activeTag={activeTag}
                onClearCategory={() => setActiveCat(null)}
                onClearTag={() => setActiveTag(null)}
                onClearSearch={() => setSearch("")}
                onClearFilters={clearFilters}
              />

              <div className="catalog-content">
                {filtered.length === 0 ? (
                  <EmptyState
                    tab={tab}
                    hasFilters={hasFilters}
                    onClearFilters={clearFilters}
                    onAdd={() => setModal({ mode:"add" })}
                  />
                ) : (
                  <div style={{ columns, gap:16 }}>
                    {filtered.map((script) => (
                      <div key={script.id} style={{ breakInside:"avoid", marginBottom:16 }}>
                        <ScriptCard
                          script={script}
                          isFav={favorites.includes(script.id)}
                          activeTag={activeTag}
                          onFav={() => toggleFav(script.id)}
                          onEdit={() => setModal({ mode:"edit", script })}
                          onDelete={() => setDelTarget(script)}
                          onTagClick={(tag) => {
                            setActiveTag(tag === activeTag ? null : tag);
                            setActiveCat(null);
                          }}
                          onCopy={(view) => pushToast("Copied to clipboard", `${script.title} • ${view}`)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>

      {modal && (
        <ScriptModal
          mode={modal.mode}
          script={modal.script}
          extraCats={extraCats}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}

      {delTarget && (
        <DeleteConfirm
          title={delTarget.title}
          onConfirm={handleDelete}
          onClose={() => setDelTarget(null)}
        />
      )}
    </div>
  );
}
