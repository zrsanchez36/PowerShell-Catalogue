import { useState } from "react";
import { BUILTIN_CATS, EMPTY_FORM } from "../data/catalogData";
import { normalizeTags } from "../lib/catalog";
import { useDialogFocus } from "../hooks/useDialogFocus";

export function ScriptModal({ mode, script, extraCats, onSave, onClose }) {
  const dialogRef = useDialogFocus(onClose);
  const [form, setForm] = useState(() => (
    mode === "edit" && script
      ? {
          title:script.title,
          cat:script.cat,
          customCat:"",
          desc:script.desc,
          tags:script.tags.join(", "),
          code:script.code,
          output:script.output || "",
          prerequisites:script.prerequisites || "",
          modules:script.modules || "",
          requiresAdmin:Boolean(script.requiresAdmin),
          safety:script.safety || "safe",
          psVersion:script.psVersion || "PowerShell 5.1 / 7.x",
          environment:script.environment || "",
          author:script.author || "",
          notes:script.notes || "",
        }
      : EMPTY_FORM
  ));

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const allCats = [...BUILTIN_CATS, ...extraCats.filter((cat) => !BUILTIN_CATS.includes(cat))].sort();
  const isNew = form.cat === "__new__";
  const title = form.title.trim();
  const code = form.code.trim();
  const chosenCat = isNew ? form.customCat.trim() : form.cat;
  const valid = title && code && chosenCat;
  const errors = [];

  if (!title) errors.push("Title is required.");
  if (!chosenCat) errors.push("Category is required.");
  if (!code) errors.push("Script body is required.");

  const submit = () => {
    if (!valid) return;

    onSave({
      title,
      cat:chosenCat,
      desc:form.desc.trim(),
      tags:normalizeTags(form.tags),
      code:form.code,
      output:form.output.trim(),
      prerequisites:form.prerequisites.trim(),
      modules:form.modules.trim(),
      requiresAdmin:Boolean(form.requiresAdmin),
      safety:form.safety,
      psVersion:form.psVersion.trim(),
      environment:form.environment.trim(),
      author:form.author.trim(),
      notes:form.notes.trim(),
    });
  };

  const field = (extra = {}) => ({
    className:"soft-input",
    style:{
      width:"100%",
      ...extra,
    },
  });

  const labelStyle = {
    fontSize:11.5,
    fontWeight:700,
    color:"#64748b",
    display:"block",
    marginBottom:5,
    textTransform:"uppercase",
    letterSpacing:".05em",
  };

  return (
    <div
      className="modal-scrim"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card catalog-scroll"
        style={{ maxWidth:760 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="script-dialog-title"
        tabIndex={-1}
      >
        <div style={{ padding:"22px 24px 0", display:"flex", alignItems:"center", justifyContent:"space-between", gap:12 }}>
          <div>
            <h2 id="script-dialog-title" style={{ fontSize:20, fontWeight:700, color:"#0f172a", margin:0 }}>
              {mode === "add" ? "Add New Script" : "Edit Script"}
            </h2>
            <p style={{ fontSize:12.5, color:"#64748b", margin:"6px 0 0" }}>
              Everything here is stored locally on this device until you export it.
            </p>
          </div>
          <button type="button" onClick={onClose} className="modal-close" aria-label="Close script editor">
            ✕
          </button>
        </div>

        <div style={{ padding:"18px 24px 24px", display:"flex", flexDirection:"column", gap:14 }}>
          <div className="plaintext-storage-warning" role="note">
            <strong>Plaintext storage:</strong> Saved snippets are not encrypted. Browser storage and the desktop app store are not secure places for passwords, tokens, credentials, or other secrets.
          </div>

          {errors.length > 0 && (
            <div
              role="alert"
              style={{
                background:"#fff7ed",
                border:"1px solid #fdba74",
                borderRadius:12,
                padding:"11px 12px",
                color:"#9a3412",
                fontSize:12.5,
              }}
            >
              {errors.join(" ")}
            </div>
          )}

          <div style={{ display:"grid", gap:14 }}>
            <div>
              <label htmlFor="script-title" style={labelStyle}>Title *</label>
              <input
                {...field()}
                id="script-title"
                value={form.title}
                onChange={(event) => setField("title", event.target.value)}
                placeholder="e.g. Reset Local Admin Password"
                autoFocus
                data-dialog-autofocus
              />
            </div>

            <div style={{ display:"grid", gridTemplateColumns:isNew ? "1fr 1fr" : "1fr", gap:10 }}>
              <div>
                <label htmlFor="script-category" style={labelStyle}>Category *</label>
                <select {...field()} id="script-category" value={form.cat} onChange={(event) => setField("cat", event.target.value)}>
                  {allCats.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__new__">+ New category…</option>
                </select>
              </div>

              {isNew && (
                <div>
                  <label htmlFor="script-custom-category" style={labelStyle}>Category name *</label>
                  <input
                    {...field()}
                    id="script-custom-category"
                    value={form.customCat}
                    onChange={(event) => setField("customCat", event.target.value)}
                    placeholder="e.g. Exchange"
                  />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="script-description" style={labelStyle}>Description</label>
              <input
                {...field()}
                id="script-description"
                value={form.desc}
                onChange={(event) => setField("desc", event.target.value)}
                placeholder="Brief explanation of what this script does"
              />
            </div>

            <div style={{ display:"grid", gap:10, gridTemplateColumns:"1fr 1fr" }}>
              <div>
                <label htmlFor="script-tags" style={labelStyle}>Tags <span style={{ fontWeight:400, textTransform:"none" }}>(comma-separated)</span></label>
                <input
                  {...field()}
                  id="script-tags"
                  value={form.tags}
                  onChange={(event) => setField("tags", event.target.value)}
                  placeholder="e.g. user, password, AD"
                />
              </div>
              <div>
                <label htmlFor="script-author" style={labelStyle}>Author</label>
                <input
                  {...field()}
                  id="script-author"
                  value={form.author}
                  onChange={(event) => setField("author", event.target.value)}
                  placeholder="e.g. Zsoreign Sanchez"
                />
              </div>
            </div>

            <div style={{ display:"grid", gap:10, gridTemplateColumns:"1fr 1fr" }}>
              <div>
                <label htmlFor="script-version" style={labelStyle}>PowerShell version</label>
                <input
                  {...field()}
                  id="script-version"
                  value={form.psVersion}
                  onChange={(event) => setField("psVersion", event.target.value)}
                  placeholder="e.g. PowerShell 5.1 / 7.x"
                />
              </div>
              <div>
                <label htmlFor="script-environment" style={labelStyle}>Environment</label>
                <input
                  {...field()}
                  id="script-environment"
                  value={form.environment}
                  onChange={(event) => setField("environment", event.target.value)}
                  placeholder="e.g. AD / Windows endpoint / Exchange"
                />
              </div>
            </div>

            <div style={{ display:"grid", gap:10, gridTemplateColumns:"1fr 1fr" }}>
              <div>
                <label htmlFor="script-modules" style={labelStyle}>Required modules</label>
                <input
                  {...field()}
                  id="script-modules"
                  value={form.modules}
                  onChange={(event) => setField("modules", event.target.value)}
                  placeholder="e.g. ActiveDirectory, ExchangeOnlineManagement"
                />
              </div>
              <div>
                <label htmlFor="script-prerequisites" style={labelStyle}>Prerequisites</label>
                <input
                  {...field()}
                  id="script-prerequisites"
                  value={form.prerequisites}
                  onChange={(event) => setField("prerequisites", event.target.value)}
                  placeholder="e.g. Run in elevated console, VPN connection"
                />
              </div>
            </div>

            <div style={{ display:"grid", gap:10, gridTemplateColumns:"1fr 1fr" }}>
              <div>
                <label htmlFor="script-safety" style={labelStyle}>Safety level</label>
                <select {...field()} id="script-safety" value={form.safety} onChange={(event) => setField("safety", event.target.value)}>
                  <option value="safe">Safe / read-only</option>
                  <option value="caution">Use caution</option>
                  <option value="destructive">Potentially destructive</option>
                </select>
              </div>
              <div style={{ display:"flex", alignItems:"end" }}>
                <label style={{ display:"flex", alignItems:"center", gap:8, fontSize:13, color:"#334155", cursor:"pointer" }}>
                  <input id="script-requires-admin" type="checkbox" checked={form.requiresAdmin} onChange={(event) => setField("requiresAdmin", event.target.checked)} />
                  Requires admin
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="script-code" style={labelStyle}>Script *</label>
              <textarea
                {...field({
                  minHeight:190,
                  resize:"vertical",
                  lineHeight:1.65,
                  fontFamily:"'SFMono-Regular','Cascadia Code','Menlo',monospace",
                  fontSize:12,
                  background:"#0b1220",
                  color:"#e2e8f0",
                  border:"1px solid #1e293b",
                })}
                id="script-code"
                value={form.code}
                onChange={(event) => setField("code", event.target.value)}
                placeholder="# Paste your PowerShell script here…"
              />
            </div>

            <div>
              <label htmlFor="script-output" style={labelStyle}>Example output</label>
              <textarea
                {...field({
                  minHeight:120,
                  resize:"vertical",
                  lineHeight:1.65,
                  fontFamily:"'SFMono-Regular','Cascadia Code','Menlo',monospace",
                  fontSize:12,
                  background:"#0b1220",
                  color:"#a3e635",
                  border:"1px solid #1e293b",
                })}
                id="script-output"
                value={form.output}
                onChange={(event) => setField("output", event.target.value)}
                placeholder="Optional sample output…"
              />
            </div>

            <div>
              <label htmlFor="script-notes" style={labelStyle}>Notes / warnings</label>
              <textarea
                {...field({ minHeight:110, resize:"vertical", lineHeight:1.6 })}
                id="script-notes"
                value={form.notes}
                onChange={(event) => setField("notes", event.target.value)}
                placeholder="Optional operational notes, caveats, or cleanup warnings…"
              />
            </div>
          </div>

          <div style={{ display:"flex", gap:8, justifyContent:"flex-end", paddingTop:2 }}>
            <button type="button" className="secondary-action" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="primary-action" onClick={submit} disabled={!valid}>
              {mode === "add" ? "Add Script" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DeleteConfirm({ title, onConfirm, onClose }) {
  const dialogRef = useDialogFocus(onClose);

  return (
    <div className="modal-scrim">
      <div
        ref={dialogRef}
        className="modal-card"
        style={{ maxWidth:380 }}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
        tabIndex={-1}
      >
        <div style={{ padding:"24px 24px 20px" }}>
          <h3 id="delete-dialog-title" style={{ fontSize:18, fontWeight:700, color:"#0f172a", margin:"0 0 10px" }}>
            Delete script?
          </h3>
          <p id="delete-dialog-description" style={{ fontSize:13.5, color:"#64748b", margin:"0 0 22px", lineHeight:1.6 }}>
            <strong>{title}</strong> will be permanently removed from this device.
          </p>
          <div style={{ display:"flex", gap:8, justifyContent:"flex-end" }}>
            <button type="button" className="secondary-action" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="danger-action" onClick={onConfirm}>
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
