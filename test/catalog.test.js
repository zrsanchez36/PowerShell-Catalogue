import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  buildBuiltinScripts,
  filterAndSortScripts,
  IMPORT_LIMITS,
  loadAppState,
  mergeImportedScripts,
  normalizeScript,
  normalizeTags,
  persistFavorites,
  readImportSource,
  tokenizePowerShell,
} from "../src/lib/catalog.js";

function installLocalStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  globalThis.window = {
    localStorage:{
      getItem:key => values.get(key) ?? null,
      setItem:(key, value) => values.set(key, value),
    },
  };
  return values;
}

afterEach(() => {
  delete globalThis.window;
});

test("built-in favorites survive application reload", async () => {
  installLocalStorage({
    "ps:user-scripts:v2":"[]",
    "ps:favorites:v2":JSON.stringify(["b1", "missing-script"]),
  });

  const state = await loadAppState();
  assert.deepEqual(state.favorites, ["b1"]);
});

test("storage write failures are reported to callers", async () => {
  globalThis.window = {
    localStorage:{
      getItem:() => null,
      setItem:() => {
        throw new Error("quota exceeded");
      },
    },
  };

  await assert.rejects(
    persistFavorites(["b1"]),
    /Unable to write catalogue storage key "ps:favorites:v2"/
  );
});

test("normalization applies aliases, defaults, and unique tags", () => {
  const result = normalizeScript({
    title:"  Audit users  ",
    category:"Security",
    code:" Get-ADUser -Filter * ",
    tags:"audit, AD, audit",
    modules:["ActiveDirectory", " Microsoft.Graph "],
  }, { isUser:true });

  assert.equal(result.valid, true);
  assert.equal(result.script.title, "Audit users");
  assert.equal(result.script.cat, "Security");
  assert.deepEqual(result.script.tags, ["audit", "AD"]);
  assert.equal(result.script.modules, "ActiveDirectory, Microsoft.Graph");
  assert.equal(result.script.safety, "safe");
  assert.equal(result.script.isUser, true);
});

test("invalid catalogue items are rejected", () => {
  const result = normalizeScript({ title:"Missing fields" });
  assert.equal(result.valid, false);
  assert.deepEqual(result.errors, [
    "Missing required field: cat.",
    "Missing required field: code.",
  ]);
});

test("imports skip duplicates and invalid items while resolving id collisions", () => {
  const existing = normalizeScript({
    id:"shared-id",
    title:"Existing",
    cat:"System",
    code:"Get-Date",
  }, { isUser:true }).script;

  const result = mergeImportedScripts([
    { id:"duplicate", title:"Existing", cat:"System", code:"Get-Date" },
    { id:"invalid", title:"No code", cat:"System" },
    { id:"shared-id", title:"New script", cat:"Network", code:"Test-Connection localhost" },
  ], [existing]);

  assert.equal(result.imported, 1);
  assert.equal(result.skipped, 1);
  assert.equal(result.invalid, 1);
  assert.equal(result.scripts.length, 1);
  assert.notEqual(result.scripts[0].id, "shared-id");
});

test("imports reject files that exceed the byte limit before reading them", async () => {
  let readAttempted = false;
  const file = {
    size:IMPORT_LIMITS.maxFileBytes + 1,
    async text() {
      readAttempted = true;
      return "[]";
    },
  };

  await assert.rejects(readImportSource(file), /5 MB or smaller/);
  assert.equal(readAttempted, false);
});

test("imports reject collections that exceed the item limit", () => {
  const item = { title:"Status", cat:"System", code:"Get-Date" };
  const items = Array.from({ length:IMPORT_LIMITS.maxItems + 1 }, () => item);
  const result = mergeImportedScripts(items);

  assert.equal(result.imported, 0);
  assert.match(result.error, new RegExp(`at most ${IMPORT_LIMITS.maxItems}`));
});

test("imports skip fields and tags that exceed schema limits", () => {
  const result = mergeImportedScripts([
    {
      title:"x".repeat(IMPORT_LIMITS.fields.title + 1),
      cat:"System",
      code:"Get-Date",
    },
    {
      title:"Bad tags",
      cat:"System",
      code:"Get-Date",
      tags:{ unsafe:true },
    },
  ]);

  assert.equal(result.imported, 0);
  assert.equal(result.invalid, 2);
});

test("filtering combines view, category, search, and sorting", () => {
  const scripts = [
    normalizeScript({ id:"1", title:"Zulu", cat:"System", code:"Get-Date", tags:["time"] }, { isUser:true }).script,
    normalizeScript({ id:"2", title:"Alpha", cat:"Network", code:"Test-Connection host", tags:["ping"] }, { isUser:false }).script,
    normalizeScript({ id:"3", title:"Beta", cat:"System", code:"Get-Service", tags:["service"] }, { isUser:true }).script,
  ];

  const result = filterAndSortScripts({
    allScripts:scripts,
    tab:"mine",
    activeCat:"System",
    activeTag:null,
    favorites:[],
    search:"get",
    sort:"title-asc",
  });

  assert.deepEqual(result.map((script) => script.title), ["Beta", "Zulu"]);
});

test("syntax highlighting returns text tokens without generating HTML", () => {
  const input = "<script>$value = Get-Date -Format 'o'</script>";
  const tokens = tokenizePowerShell(input);

  assert.equal(tokens.map((token) => token.text).join(""), input);
  assert.equal(tokens.some((token) => token.type === "variable" && token.text === "$value"), true);
  assert.equal(tokens.some((token) => token.type === "cmdlet" && token.text === "Get-Date"), true);
  assert.equal(tokens.every((token) => !token.text.includes("&lt;")), true);
});

test("tag normalization accepts arrays and comma-separated values", () => {
  assert.deepEqual(normalizeTags("one, two, one"), ["one", "two"]);
  assert.deepEqual(normalizeTags([" one ", "", "two"]), ["one", "two"]);
});

test("the built-in catalogue has stable unique identifiers", () => {
  const builtins = buildBuiltinScripts();
  assert.equal(builtins.length, 20);
  assert.equal(new Set(builtins.map((script) => script.id)).size, builtins.length);
  assert.equal(builtins.every((script) => script.isUser === false), true);
});
