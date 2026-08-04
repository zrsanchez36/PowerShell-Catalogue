import { useEffect, useMemo, useState } from "react";
import { SORT_OPTIONS } from "./data/catalogData";
import {
  filterAndSortScripts,
  getColumnLayout,
  isDesktopApp,
  readImportSource,
  saveExportPayload,
} from "./lib/catalog";
import { CatalogSidebar, CatalogToolbar, EmptyState, StorageNotice, Toasts } from "./components/CatalogChrome";
import ScriptCard from "./components/ScriptCard";
import { DeleteConfirm, ScriptModal } from "./components/ScriptModal";
import { useCatalogueState } from "./hooks/useCatalogueState";
import { useToasts } from "./hooks/useToasts";
import { useWindowWidth } from "./hooks/useWindowWidth";

export default function App() {
  const desktopShell = isDesktopApp();
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [activeCat, setActiveCat] = useState(null);
  const [activeTag, setActiveTag] = useState(null);
  const [sort, setSort] = useState("title-asc");
  const [modal, setModal] = useState(null);
  const [delTarget, setDelTarget] = useState(null);
  const [catsOpen, setCatsOpen] = useState(true);
  const width = useWindowWidth();
  const { toasts, pushToast, dismissToast } = useToasts();
  const {
    userScripts,
    favorites,
    loading,
    storageError,
    allScripts,
    allCats,
    allTags,
    extraCats,
    catCounts,
    addScript,
    updateScript,
    deleteScript,
    toggleFavorite,
    importItems,
    retryStorage,
  } = useCatalogueState();

  useEffect(() => {
    document.title = "PowerShell Catalogue";
  }, []);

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

  const toggleFav = async (id) => {
    try {
      const added = await toggleFavorite(id);
      pushToast(
        added ? "Added to favorites" : "Removed from favorites",
        allScripts.find((script) => script.id === id)?.title || ""
      );
    } catch {
      pushToast("Favorite not saved", "Your storage could not be updated.", "error");
    }
  };

  const handleSave = async (data) => {
    try {
      if (modal.mode === "add") {
        await addScript(data);
        pushToast("Script added", data.title);
      } else {
        await updateScript(modal.script.id, data);
        pushToast("Script updated", data.title);
      }

      setModal(null);
    } catch {
      pushToast("Script not saved", "Your storage could not be updated.", "error");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteScript(delTarget.id);
      pushToast("Script deleted", delTarget.title);
      setDelTarget(null);
    } catch {
      pushToast("Script not deleted", "Your storage could not be updated.", "error");
    }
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
    const text = await readImportSource(file).catch((error) => {
      pushToast("Import failed", error?.message || "The selected file could not be read.", "error");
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

    try {
      const result = await importItems(parsed);

      if (result.error) {
        pushToast("Import failed", result.error, "error");
      } else if (!result.scripts.length) {
        pushToast(
          "No scripts imported",
          result.invalid
            ? `${result.invalid} invalid item(s) found and skipped.`
            : "Everything in that file already exists in your catalogue."
        );
      } else {
        pushToast(
          "Import complete",
          `${result.imported} imported • ${result.skipped} duplicate • ${result.invalid} invalid`
        );
      }
    } catch {
      pushToast("Import not saved", "Your storage could not be updated.", "error");
    }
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
      <Toasts items={toasts} onDismiss={dismissToast} />
      <StorageNotice error={storageError} onRetry={retryStorage} />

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
