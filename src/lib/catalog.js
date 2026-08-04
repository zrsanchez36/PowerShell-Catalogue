import { isTauri } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import { LazyStore } from "@tauri-apps/plugin-store";
import { BUILTIN } from "../data/catalogData.js";

const STORAGE_KEYS = {
  scripts: "ps:user-scripts:v2",
  favorites: "ps:favorites:v2",
};

const LEGACY_KEYS = {
  scripts: "ps:user-scripts",
  favorites: "ps:favorites",
};

const DESKTOP_STORE_FILE = "catalogue-state.json";
const EXPORT_FILENAME = "my-powershell-catalogue-scripts.json";
const BUILTIN_TIMESTAMP = "2026-04-07T00:00:00.000Z";

const PS_CMDLETS = [
  "Get-ADUser","Search-ADAccount","Unlock-ADAccount","Get-ADGroupMember","Get-ADGroup",
  "Export-Csv","Import-Csv","Get-PSDrive","Get-Process","Get-CimInstance","Get-ItemProperty",
  "Get-NetTCPConnection","Get-NetAdapter","Get-NetIPAddress","Get-WinEvent","Get-ChildItem",
  "ForEach-Object","Where-Object","Select-Object","Sort-Object","Measure-Object",
  "Format-Table","Format-List","Write-Host","Test-Connection","Disable-ADAccount","Get-Date",
  "Select-String","Get-Content","Get-Service","Get-EventLog","New-Item","Remove-Item",
  "Set-Content","Copy-Item","Move-Item","Rename-Item","Get-Acl","Set-Acl",
  "ipconfig","netsh",
];

export function highlight(raw = "") {
  const input = String(raw);
  const esc = (value) => value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const kwPat = PS_CMDLETS.map((cmdlet) => cmdlet.replace(/[-]/g, "\\$&")).join("|");

  const re = new RegExp(
    `("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')` +
    `|(#[^\\n]*)` +
    `|(\\$[\\w]+)` +
    `|\\b(${kwPat})\\b` +
    `|\\b(if|else|foreach|while|do|try|catch|finally|function|return|param|switch|break|continue|exit)\\b` +
    `|(?<![\\w])-([A-Za-z][A-Za-z0-9_-]*)` +
    `|\\b(\\d+(?:\\.\\d+)?)\\b`,
    "g"
  );

  let out = "";
  let last = 0;
  let match;

  const span = (color, text, extra = "") =>
    `<span style="color:${color}${extra}">${esc(text)}</span>`;

  while ((match = re.exec(input)) !== null) {
    if (match.index > last) {
      out += span("#e2e8f0", input.slice(last, match.index));
    }

    const [full, stringToken, commentToken, variableToken, cmdToken, controlToken, paramToken, numberToken] = match;

    if (stringToken !== undefined) out += span("#86efac", stringToken);
    else if (commentToken !== undefined) out += span("#64748b", commentToken, ";font-style:italic");
    else if (variableToken !== undefined) out += span("#93c5fd", variableToken);
    else if (cmdToken !== undefined) out += span("#f472b6", cmdToken, ";font-weight:500");
    else if (controlToken !== undefined) out += span("#c084fc", controlToken);
    else if (paramToken !== undefined) out += span("#fbbf24", `-${paramToken}`);
    else if (numberToken !== undefined) out += span("#fb923c", numberToken);
    else out += span("#e2e8f0", full);

    last = match.index + full.length;
  }

  if (last < input.length) {
    out += span("#e2e8f0", input.slice(last));
  }

  return out;
}

function getStorageApi() {
  if (isDesktopApp()) {
    return {
      async get(key) {
        const store = await getDesktopStore();
        return store ? await store.get(key) : null;
      },
      async set(key, value) {
        const store = await getDesktopStore();
        if (!store) return;
        await store.set(key, value);
        await store.save();
      },
    };
  }

  if (typeof window !== "undefined" && window.storage?.get && window.storage?.set) {
    return {
      async get(key) {
        const result = await window.storage.get(key);
        return result ? result.value : null;
      },
      async set(key, value) {
        await window.storage.set(key, JSON.stringify(value));
      },
    };
  }

  if (typeof window !== "undefined" && window.localStorage) {
    return {
      async get(key) {
        return window.localStorage.getItem(key);
      },
      async set(key, value) {
        window.localStorage.setItem(key, JSON.stringify(value));
      },
    };
  }

  return {
    async get() {
      return null;
    },
    async set() {},
  };
}

async function sGet(key, fallback) {
  try {
    const raw = await getStorageApi().get(key);
    if (raw == null) return fallback;
    return typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch (error) {
    throw new Error(`Unable to read catalogue storage key "${key}".`, { cause:error });
  }
}

async function sSet(key, value) {
  try {
    await getStorageApi().set(key, value);
  } catch (error) {
    throw new Error(`Unable to write catalogue storage key "${key}".`, { cause:error });
  }
}

let desktopStorePromise;

export function isDesktopApp() {
  return typeof window !== "undefined" && isTauri();
}

async function getDesktopStore() {
  if (!isDesktopApp()) return null;

  if (!desktopStorePromise) {
    desktopStorePromise = Promise.resolve(new LazyStore(DESKTOP_STORE_FILE, {
      defaults: {},
      autoSave:false,
    }));
  }

  return desktopStorePromise;
}

function readBrowserStorageValue(key, fallback) {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return fallback;
    }

    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function getDesktopMigrationFallback() {
  if (!isDesktopApp()) {
    return {
      scripts:null,
      favorites:null,
      legacyScripts:[],
      legacyFavorites:[],
    };
  }

  return {
    scripts:readBrowserStorageValue(STORAGE_KEYS.scripts, null),
    favorites:readBrowserStorageValue(STORAGE_KEYS.favorites, null),
    legacyScripts:readBrowserStorageValue(LEGACY_KEYS.scripts, []),
    legacyFavorites:readBrowserStorageValue(LEGACY_KEYS.favorites, []),
  };
}

function normalizeDialogPath(selection) {
  if (Array.isArray(selection)) {
    return selection[0] || null;
  }

  return selection || null;
}

export async function readImportSource(file) {
  if (file) {
    return file.text();
  }

  if (!isDesktopApp()) {
    return null;
  }

  const selectedPath = normalizeDialogPath(await open({
    title:"Import PowerShell Catalogue JSON",
    directory:false,
    multiple:false,
    filters:[
      { name:"JSON Files", extensions:["json"] },
    ],
  }));

  if (typeof selectedPath !== "string" || !selectedPath) {
    return null;
  }

  return readTextFile(selectedPath);
}

export async function saveExportPayload(scripts) {
  if (!scripts.length) {
    return { status:"empty" };
  }

  const payload = JSON.stringify(scripts, null, 2);

  if (isDesktopApp()) {
    const targetPath = await save({
      title:"Export PowerShell Catalogue JSON",
      defaultPath:EXPORT_FILENAME,
      filters:[
        { name:"JSON Files", extensions:["json"] },
      ],
    });

    if (typeof targetPath !== "string" || !targetPath) {
      return { status:"cancelled" };
    }

    await writeTextFile(targetPath, payload);
    return { status:"saved", count:scripts.length, target:targetPath };
  }

  const blob = new Blob([payload], { type:"application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = EXPORT_FILENAME;
  link.click();

  URL.revokeObjectURL(url);

  return { status:"saved", count:scripts.length, target:EXPORT_FILENAME };
}

export function nowIso() {
  return new Date().toISOString();
}

export function normalizeTags(value) {
  const items = Array.isArray(value) ? value : String(value || "").split(",");
  return [...new Set(items.map((tag) => String(tag).trim()).filter(Boolean))];
}

function normalizeListText(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean).join(", ");
  }

  return String(value || "").trim();
}

function safeString(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

export function makeId(prefix = "u") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function scriptFingerprint(script) {
  return [
    safeString(script.title).trim().toLowerCase(),
    safeString(script.cat).trim().toLowerCase(),
    safeString(script.code).trim(),
  ].join("::");
}

export function normalizeScript(raw, opts = {}) {
  if (!raw || typeof raw !== "object") {
    return { valid:false, errors:["Item is not an object."] };
  }

  const title = safeString(raw.title).trim();
  const cat = safeString(raw.cat || raw.category).trim();
  const code = safeString(raw.code).trim();

  const errors = [];
  if (!title) errors.push("Missing required field: title.");
  if (!cat) errors.push("Missing required field: cat.");
  if (!code) errors.push("Missing required field: code.");

  const normalized = {
    id: safeString(raw.id).trim() || makeId(opts.idPrefix || "u"),
    title,
    cat,
    desc: safeString(raw.desc || raw.description).trim(),
    tags: normalizeTags(raw.tags),
    code,
    output: safeString(raw.output).trim(),
    prerequisites: normalizeListText(raw.prerequisites),
    modules: normalizeListText(raw.modules),
    requiresAdmin: Boolean(raw.requiresAdmin),
    safety: ["safe", "caution", "destructive"].includes(raw.safety) ? raw.safety : "safe",
    psVersion: safeString(raw.psVersion || "PowerShell 5.1 / 7.x").trim(),
    environment: safeString(raw.environment).trim(),
    author: safeString(raw.author).trim(),
    notes: safeString(raw.notes).trim(),
    updatedAt: safeString(raw.updatedAt).trim() || nowIso(),
    createdAt: safeString(raw.createdAt).trim() || safeString(raw.updatedAt).trim() || nowIso(),
    isUser: opts.isUser ?? Boolean(raw.isUser ?? true),
  };

  return { valid: errors.length === 0, script: normalized, errors };
}

function migrateScripts(items) {
  if (!Array.isArray(items)) return [];

  return items
    .map((item) => normalizeScript(item, { isUser:true }))
    .filter((result) => result.valid)
    .map((result) => result.script);
}

export async function loadAppState() {
  const [storedScripts, storedFavorites, storedLegacyScripts, storedLegacyFavorites] = await Promise.all([
    sGet(STORAGE_KEYS.scripts, null),
    sGet(STORAGE_KEYS.favorites, null),
    sGet(LEGACY_KEYS.scripts, []),
    sGet(LEGACY_KEYS.favorites, []),
  ]);

  const migrationFallback = getDesktopMigrationFallback();
  const v2Scripts = storedScripts ?? migrationFallback.scripts;
  const v2Favs = storedFavorites ?? migrationFallback.favorites;
  const legacyScripts = storedLegacyScripts?.length ? storedLegacyScripts : migrationFallback.legacyScripts;
  const legacyFavs = storedLegacyFavorites?.length ? storedLegacyFavorites : migrationFallback.legacyFavorites;

  const scripts = migrateScripts(v2Scripts ?? legacyScripts ?? []);
  const validFavoriteIds = new Set([
    ...BUILTIN.map((script) => script.id),
    ...scripts.map((script) => script.id),
  ]);
  const favorites = [...new Set(
    (v2Favs ?? legacyFavs ?? []).filter((id) => validFavoriteIds.has(id))
  )];

  if (storedScripts == null && (migrationFallback.scripts != null || legacyScripts?.length)) {
    await sSet(STORAGE_KEYS.scripts, scripts);
  }

  if (storedFavorites == null && (migrationFallback.favorites != null || legacyFavs?.length)) {
    await sSet(STORAGE_KEYS.favorites, favorites);
  }

  return { scripts, favorites };
}

export async function persistScripts(scripts) {
  await sSet(STORAGE_KEYS.scripts, scripts);
}

export async function persistFavorites(favorites) {
  await sSet(STORAGE_KEYS.favorites, favorites);
}

export async function persistCatalogueState({ scripts, favorites }) {
  await persistScripts(scripts);
  await persistFavorites(favorites);
}

export function mergeImportedScripts(items, existingScripts = []) {
  if (!Array.isArray(items)) {
    return {
      scripts:[],
      imported:0,
      skipped:0,
      invalid:0,
      error:"JSON must contain an array of script objects.",
    };
  }

  const existingFingerprints = new Set(existingScripts.map(scriptFingerprint));
  const existingIds = new Set(existingScripts.map((script) => script.id));
  const scripts = [];
  let imported = 0;
  let skipped = 0;
  let invalid = 0;

  for (const item of items) {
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

    scripts.push(result.script);
    existingIds.add(result.script.id);
    existingFingerprints.add(fingerprint);
    imported += 1;
  }

  return { scripts, imported, skipped, invalid, error:null };
}

export function buildBuiltinScripts() {
  return BUILTIN.map((script) => (
    normalizeScript(
      {
        ...script,
        isUser:false,
        updatedAt: BUILTIN_TIMESTAMP,
        createdAt: BUILTIN_TIMESTAMP,
      },
      { isUser:false }
    ).script
  ));
}

export function filterAndSortScripts({
  allScripts,
  tab,
  activeCat,
  activeTag,
  favorites,
  search,
  sort,
}) {
  let list = [...allScripts];

  if (tab === "mine") list = list.filter((script) => script.isUser);
  if (tab === "starred") list = list.filter((script) => favorites.includes(script.id));
  if (activeCat) list = list.filter((script) => script.cat === activeCat);
  if (activeTag) list = list.filter((script) => script.tags.includes(activeTag));

  if (search) {
    const query = search.toLowerCase();
    list = list.filter((script) => (
      script.title.toLowerCase().includes(query) ||
      (script.desc || "").toLowerCase().includes(query) ||
      script.tags.some((tag) => tag.toLowerCase().includes(query)) ||
      script.code.toLowerCase().includes(query) ||
      script.cat.toLowerCase().includes(query) ||
      (script.modules || "").toLowerCase().includes(query) ||
      (script.environment || "").toLowerCase().includes(query) ||
      (script.notes || "").toLowerCase().includes(query) ||
      (script.author || "").toLowerCase().includes(query)
    ));
  }

  list.sort((left, right) => {
    switch (sort) {
      case "title-desc":
        return right.title.localeCompare(left.title);
      case "updated-desc":
        return new Date(right.updatedAt || 0) - new Date(left.updatedAt || 0);
      case "updated-asc":
        return new Date(left.updatedAt || 0) - new Date(right.updatedAt || 0);
      case "cat-asc":
        return left.cat.localeCompare(right.cat) || left.title.localeCompare(right.title);
      case "favorites-first":
        return Number(favorites.includes(right.id)) - Number(favorites.includes(left.id)) || left.title.localeCompare(right.title);
      case "title-asc":
      default:
        return left.title.localeCompare(right.title);
    }
  });

  return list;
}

export function getColumnLayout(width) {
  if (width < 900) return "1";
  if (width < 1450) return "2 420px";
  return "3 360px";
}
