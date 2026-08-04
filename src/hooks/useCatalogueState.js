import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildBuiltinScripts,
  loadAppState,
  makeId,
  mergeImportedScripts,
  normalizeScript,
  nowIso,
  persistCatalogueState,
  persistFavorites,
  persistScripts,
} from "../lib/catalog";

export function useCatalogueState() {
  const [userScripts, setUserScripts] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [storageError, setStorageError] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  const builtinScripts = useMemo(() => buildBuiltinScripts(), []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);

      try {
        const state = await loadAppState();
        if (cancelled) return;
        setUserScripts(state.scripts);
        setFavorites(state.favorites);
        setStorageError(null);
      } catch (error) {
        if (cancelled) return;
        setStorageError(error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  const allScripts = useMemo(
    () => [...builtinScripts, ...userScripts],
    [builtinScripts, userScripts]
  );

  const allCats = useMemo(
    () => [...new Set(allScripts.map((script) => script.cat))].sort(),
    [allScripts]
  );

  const allTags = useMemo(
    () => [...new Set(allScripts.flatMap((script) => script.tags))]
      .sort((left, right) => left.localeCompare(right)),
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

  const persist = useCallback(async (operation) => {
    try {
      await operation();
      setStorageError(null);
    } catch (error) {
      setStorageError(error);
      throw error;
    }
  }, []);

  const addScript = useCallback(async (data) => {
    const result = normalizeScript({
      ...data,
      id:makeId("u"),
      isUser:true,
      createdAt:nowIso(),
      updatedAt:nowIso(),
    }, { isUser:true });
    const nextScripts = [...userScripts, result.script];

    await persist(() => persistScripts(nextScripts));
    setUserScripts(nextScripts);
    return result.script;
  }, [persist, userScripts]);

  const updateScript = useCallback(async (id, data) => {
    let updatedScript = null;
    const nextScripts = userScripts.map((script) => {
      if (script.id !== id) return script;

      updatedScript = normalizeScript({
        ...script,
        ...data,
        id:script.id,
        createdAt:script.createdAt,
        updatedAt:nowIso(),
      }, { isUser:true }).script;
      return updatedScript;
    });

    if (!updatedScript) {
      throw new Error("The script being edited no longer exists.");
    }

    await persist(() => persistScripts(nextScripts));
    setUserScripts(nextScripts);
    return updatedScript;
  }, [persist, userScripts]);

  const deleteScript = useCallback(async (id) => {
    const nextScripts = userScripts.filter((script) => script.id !== id);
    const nextFavorites = favorites.filter((favoriteId) => favoriteId !== id);

    await persist(() => persistCatalogueState({
      scripts:nextScripts,
      favorites:nextFavorites,
    }));
    setUserScripts(nextScripts);
    setFavorites(nextFavorites);
  }, [favorites, persist, userScripts]);

  const toggleFavorite = useCallback(async (id) => {
    const added = !favorites.includes(id);
    const nextFavorites = added
      ? [...favorites, id]
      : favorites.filter((favoriteId) => favoriteId !== id);

    await persist(() => persistFavorites(nextFavorites));
    setFavorites(nextFavorites);
    return added;
  }, [favorites, persist]);

  const importItems = useCallback(async (items) => {
    const result = mergeImportedScripts(items, userScripts);
    if (!result.scripts.length) return result;

    const nextScripts = [...userScripts, ...result.scripts];
    await persist(() => persistScripts(nextScripts));
    setUserScripts(nextScripts);
    return result;
  }, [persist, userScripts]);

  return {
    userScripts,
    favorites,
    loading,
    storageError,
    builtinScripts,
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
    retryStorage:() => setLoadAttempt((attempt) => attempt + 1),
  };
}
