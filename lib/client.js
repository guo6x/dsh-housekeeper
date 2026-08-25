window.__ModuleLoader__.load({ id: 'dsh-housekeeper', factory: (require) => { var module = { exports: {} }; var exports = module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.jsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);
var import_react = __toESM(require("react"), 1);
var name = "dsh-housekeeper";
var inject = ["slots"];
var sectionStyle = {
  background: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 10,
  padding: "12px 14px",
  marginBottom: 12
};
var h3Style = { margin: "0 0 10px", fontSize: 14, fontWeight: 700 };
var tableStyle = { width: "100%", borderCollapse: "collapse", fontSize: 12 };
var cellStyle = { padding: "4px 8px", borderBottom: "1px solid rgba(255,255,255,0.08)", textAlign: "left" };
var monoStyle = { fontFamily: "Consolas, monospace", fontSize: 11, opacity: 0.85 };
var btnStyle = {
  background: "rgba(255,255,255,0.12)",
  color: "inherit",
  border: "1px solid rgba(255,255,255,0.2)",
  borderRadius: 6,
  padding: "5px 12px",
  cursor: "pointer",
  fontSize: 12
};
var dangerBtnStyle = { ...btnStyle, background: "rgba(220,80,70,0.25)", borderColor: "rgba(220,80,70,0.5)" };
var staleStyle = { color: "#e0b060", fontWeight: 700 };
function fmtBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}
function fmtAge(mtime) {
  if (mtime === null || mtime === void 0) return "\u672A\u77E5";
  const days = Math.floor((Date.now() - mtime) / 864e5);
  if (days < 1) return "\u4ECA\u5929";
  if (days === 1) return "1 \u5929\u524D";
  return `${days} \u5929\u524D`;
}
function useHousekeeperState() {
  const [state, setState] = (0, import_react.useState)(null);
  const [error, setError] = (0, import_react.useState)("");
  const refresh = (0, import_react.useCallback)(async () => {
    try {
      const res = await fetch("/housekeeper/state", { cache: "no-store" });
      if (!res.ok) throw new Error(`http ${res.status}`);
      setState(await res.json());
      setError("");
    } catch (err) {
      setError(String(err.message ?? err));
    }
  }, []);
  (0, import_react.useEffect)(() => {
    refresh();
  }, [refresh]);
  return { state, error, refresh };
}
function ToolchainTable({ inventory }) {
  if (!inventory?.length) return import_react.default.createElement("div", null, "\u6682\u65E0\u6570\u636E");
  return import_react.default.createElement(
    "table",
    { style: tableStyle },
    import_react.default.createElement(
      "tbody",
      null,
      inventory.map((tool) => import_react.default.createElement(
        "tr",
        { key: tool.name },
        import_react.default.createElement("td", { style: { ...cellStyle, width: 130 } }, tool.display),
        import_react.default.createElement(
          "td",
          { style: cellStyle },
          tool.path ? import_react.default.createElement("span", { style: monoStyle }, tool.path) : import_react.default.createElement("span", { style: { opacity: 0.5 } }, "\u672A\u627E\u5230")
        ),
        import_react.default.createElement(
          "td",
          { style: { ...cellStyle, width: 220 } },
          tool.version ? import_react.default.createElement("span", { style: monoStyle }, tool.version) : import_react.default.createElement("span", { style: { opacity: 0.4 } }, "\u2014")
        )
      ))
    )
  );
}
function PreviewRow({ path }) {
  const [preview, setPreview] = (0, import_react.useState)(null);
  const [error, setError] = (0, import_react.useState)("");
  (0, import_react.useEffect)(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`/housekeeper/preview?path=${encodeURIComponent(path)}`, { cache: "no-store" });
        if (!res.ok) throw new Error(`http ${res.status}`);
        const data = await res.json();
        if (!alive) return;
        if (data.ok) setPreview(data);
        else setError(data.error);
      } catch (err) {
        if (alive) setError(String(err.message ?? err));
      }
    })();
    return () => {
      alive = false;
    };
  }, [path]);
  if (error) return import_react.default.createElement("tr", null, import_react.default.createElement("td", { colSpan: 5, style: cellStyle }, `\u9884\u89C8\u5931\u8D25\uFF1A${error}`));
  if (preview === null) return import_react.default.createElement("tr", null, import_react.default.createElement("td", { colSpan: 5, style: cellStyle }, "\u52A0\u8F7D\u4E2D\u2026"));
  if (preview.entries.length === 0) return import_react.default.createElement("tr", null, import_react.default.createElement("td", { colSpan: 5, style: cellStyle }, "\u7A7A\u76EE\u5F55"));
  return import_react.default.createElement(
    import_react.default.Fragment,
    null,
    preview.entries.map((entry) => import_react.default.createElement(
      "tr",
      { key: entry.name, style: { background: "rgba(0,0,0,0.2)" } },
      import_react.default.createElement(
        "td",
        { colSpan: 2, style: { ...cellStyle, paddingLeft: 28 } },
        import_react.default.createElement("span", { style: monoStyle }, `${entry.dir ? "\u{1F4C1}" : "\u{1F4C4}"} ${entry.name}`)
      ),
      import_react.default.createElement("td", { style: cellStyle }, fmtBytes(entry.size)),
      import_react.default.createElement("td", { style: cellStyle }, entry.dir ? "\u2014" : ""),
      import_react.default.createElement("td", { style: cellStyle }, fmtAge(entry.mtime))
    )),
    preview.total > preview.entries.length ? import_react.default.createElement("tr", null, import_react.default.createElement("td", { colSpan: 5, style: { ...cellStyle, opacity: 0.6 } }, `\u2026\u8FD8\u6709 ${preview.total - preview.entries.length} \u9879\u672A\u5217\u51FA`)) : null
  );
}
function CachePanel({ state, refresh }) {
  const [checked, setChecked] = (0, import_react.useState)(/* @__PURE__ */ new Set());
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [result, setResult] = (0, import_react.useState)(null);
  const [plan, setPlan] = (0, import_react.useState)(null);
  const [expanded, setExpanded] = (0, import_react.useState)(null);
  const toggle = (path) => {
    const next = new Set(checked);
    if (next.has(path)) next.delete(path);
    else next.add(path);
    setChecked(next);
    setPlan(null);
  };
  const runClean = async () => {
    const paths = [...checked];
    if (paths.length === 0) return;
    setBusy(true);
    setResult(null);
    try {
      const isConfirming = plan !== null;
      const res = await fetch(isConfirming ? "/housekeeper/clean" : "/housekeeper/clean/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(isConfirming ? { token: plan.token } : { paths })
      });
      if (!res.ok) throw new Error(`http ${res.status}`);
      const outcome = await res.json();
      if (!isConfirming) {
        if (outcome.ok && outcome.token) {
          setPlan(outcome);
          setResult({ message: `\u5DF2\u751F\u6210\u4E00\u6B21\u6027\u6E05\u7406\u8BA1\u5212\uFF1A${outcome.approved.length} \u9879\uFF0C5 \u5206\u949F\u5185\u786E\u8BA4\u6267\u884C\u3002` });
        } else {
          setResult({ error: `\u6CA1\u6709\u53EF\u6E05\u7406\u7684\u76EE\u5F55\u3002${outcome.rejected?.map((item) => item.reason).join("\uFF1B") ?? ""}` });
        }
      } else {
        setPlan(null);
        setResult(outcome);
        setChecked(/* @__PURE__ */ new Set());
        setExpanded(null);
        if (outcome.ok) await refresh();
      }
    } catch (err) {
      setResult({ error: String(err.message ?? err) });
    } finally {
      setBusy(false);
    }
  };
  const caches = state?.caches ?? [];
  if (caches.length === 0) {
    return import_react.default.createElement("div", { style: { fontSize: 12, opacity: 0.6 } }, "\u6CA1\u626B\u5230\u53EF\u6E05\u7406\u7684\u7F13\u5B58\u76EE\u5F55\uFF0C\u5F88\u5E72\u51C0\u3002");
  }
  const total = caches.reduce((sum, item) => sum + item.bytes, 0);
  return import_react.default.createElement(
    "div",
    null,
    import_react.default.createElement(
      "table",
      { style: tableStyle },
      import_react.default.createElement(
        "tbody",
        null,
        caches.flatMap((item) => {
          const rows = [import_react.default.createElement(
            "tr",
            {
              key: item.path,
              style: { cursor: "pointer" },
              onClick: () => setExpanded(expanded === item.path ? null : item.path)
            },
            import_react.default.createElement(
              "td",
              { style: { ...cellStyle, width: 28 }, onClick: (event) => event.stopPropagation() },
              import_react.default.createElement("input", { type: "checkbox", checked: checked.has(item.path), onChange: () => toggle(item.path) })
            ),
            import_react.default.createElement(
              "td",
              { style: cellStyle },
              import_react.default.createElement("span", { style: monoStyle }, item.path)
            ),
            import_react.default.createElement("td", { style: { ...cellStyle, width: 90 } }, fmtBytes(item.bytes)),
            import_react.default.createElement(
              "td",
              { style: { ...cellStyle, width: 90 } },
              item.truncated ? import_react.default.createElement("span", { style: staleStyle, title: "\u626B\u63CF\u5230 4000 \u6587\u4EF6\u4E0A\u9650\u622A\u65AD\uFF0C\u5B9E\u9645\u5927\u5C0F\u66F4\u5927" }, `${item.files}+ \u6587\u4EF6*`) : `${item.files} \u6587\u4EF6`
            ),
            import_react.default.createElement(
              "td",
              { style: { ...cellStyle, width: 90 } },
              item.mtime && Date.now() - item.mtime > 30 * 864e5 ? import_react.default.createElement("span", { style: staleStyle, title: "30 \u5929\u4EE5\u4E0A\u672A\u6539\u52A8" }, `\u26A0 ${fmtAge(item.mtime)}`) : fmtAge(item.mtime)
            )
          )];
          if (expanded === item.path) rows.push(import_react.default.createElement(PreviewRow, { key: item.path + ":preview", path: item.path }));
          return rows;
        })
      )
    ),
    import_react.default.createElement(
      "div",
      { style: { marginTop: 10, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" } },
      import_react.default.createElement("button", {
        style: dangerBtnStyle,
        disabled: busy || plan === null && checked.size === 0,
        title: plan ? "\u6267\u884C\u5DF2\u751F\u6210\u7684\u4E00\u6B21\u6027\u6E05\u7406\u8BA1\u5212" : "\u5148\u751F\u6210\u6E05\u7406\u8BA1\u5212\uFF0C\u4E0D\u4F1A\u7ACB\u523B\u5220\u9664",
        onClick: runClean
      }, plan ? `\u786E\u8BA4\u6E05\u7406\uFF08${plan.approved.length} \u9879\uFF09` : `\u751F\u6210\u6E05\u7406\u8BA1\u5212\uFF08${checked.size} \u9879 / ${fmtBytes(total)}\uFF09`),
      plan ? import_react.default.createElement("button", { style: btnStyle, disabled: busy, onClick: () => setPlan(null) }, "\u53D6\u6D88\u8BA1\u5212") : null,
      import_react.default.createElement("span", { style: { fontSize: 11, opacity: 0.6 } }, plan ? "\u8BA1\u5212\u4E3A\u4E00\u6B21\u6027 token\uFF0C5 \u5206\u949F\u540E\u5931\u6548\uFF1B\u786E\u8BA4\u540E\u624D\u4F1A\u5220\u9664\u3002" : "\u70B9\u884C\u5C55\u5F00\u9884\u89C8 \xB7 * \u8868\u793A\u626B\u63CF\u622A\u65AD \xB7 \u26A0 \u957F\u671F\u672A\u52A8"),
      result ? import_react.default.createElement(
        "span",
        { style: { fontSize: 11, color: result.error ? "#e08a8a" : "#8ad08a" } },
        result.error ?? result.message ?? (result.ok === false ? result.error : `\u5DF2\u5220\u9664 ${result.removed?.length ?? 0} \u9879\uFF0C\u62D2\u7EDD ${result.rejected?.length ?? 0} \u9879`)
      ) : null
    )
  );
}
function RulesPanel() {
  const [data, setData] = (0, import_react.useState)(null);
  const [content, setContent] = (0, import_react.useState)(null);
  const [saving, setSaving] = (0, import_react.useState)(false);
  const [confirmRestore, setConfirmRestore] = (0, import_react.useState)(false);
  const [message, setMessage] = (0, import_react.useState)("");
  const load = (0, import_react.useCallback)(async () => {
    try {
      const res = await fetch("/housekeeper/rules", { cache: "no-store" });
      if (!res.ok) throw new Error(`http ${res.status}`);
      const next = await res.json();
      setData(next);
      setContent(next.content ?? "");
      if (next.content === null) setMessage("\u89C4\u5219\u6587\u4EF6\u8FD8\u4E0D\u5B58\u5728\uFF0C\u4FDD\u5B58\u540E\u5C06\u521B\u5EFA\u3002");
    } catch (err) {
      setMessage(String(err.message ?? err));
    }
  }, []);
  (0, import_react.useEffect)(() => {
    load();
  }, [load]);
  const save = async () => {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/housekeeper/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content })
      });
      if (!res.ok) throw new Error(`http ${res.status}`);
      setMessage("\u5DF2\u4FDD\u5B58\uFF08\u65E7\u7248\u5DF2\u81EA\u52A8\u5907\u4EFD\uFF09\uFF0Cagent \u4F1A\u8BDD\u5B9E\u65F6\u751F\u6548\u3002");
      setConfirmRestore(false);
      await load();
    } catch (err) {
      setMessage(String(err.message ?? err));
    } finally {
      setSaving(false);
    }
  };
  const restore = async () => {
    if (!confirmRestore) {
      setConfirmRestore(true);
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/housekeeper/rules/restore", { method: "POST" });
      if (!res.ok) throw new Error(`http ${res.status}`);
      setMessage("\u5DF2\u6062\u590D\u5230\u4E0A\u6B21\u4FDD\u5B58\u524D\u7684\u7248\u672C\uFF08\u5F53\u524D\u7248\u672C\u8F6C\u5B58\u4E3A\u5907\u4EFD\uFF09\u3002");
      setConfirmRestore(false);
      await load();
    } catch (err) {
      setMessage(String(err.message ?? err));
    } finally {
      setSaving(false);
    }
  };
  return import_react.default.createElement(
    "div",
    null,
    import_react.default.createElement(
      "div",
      { style: { fontSize: 11, opacity: 0.65, marginBottom: 8, display: "flex", gap: 12, flexWrap: "wrap" } },
      import_react.default.createElement("span", { style: monoStyle }, data?.path ?? "AGENTS.md"),
      data?.backup?.exists ? import_react.default.createElement("span", null, `\u5907\u4EFD\uFF1A${new Date(data.backup.mtime).toLocaleString()}\uFF08${fmtBytes(data.backup.bytes)}\uFF09`) : import_react.default.createElement("span", { style: { opacity: 0.5 } }, "\u6682\u65E0\u5907\u4EFD")
    ),
    import_react.default.createElement("textarea", {
      value: content ?? "",
      onChange: (event) => setContent(event.target.value),
      spellCheck: false,
      style: {
        width: "100%",
        minHeight: 260,
        boxSizing: "border-box",
        background: "rgba(0,0,0,0.25)",
        color: "inherit",
        border: "1px solid rgba(255,255,255,0.15)",
        borderRadius: 8,
        padding: 10,
        fontFamily: "Consolas, monospace",
        fontSize: 12,
        resize: "vertical"
      }
    }),
    import_react.default.createElement(
      "div",
      { style: { marginTop: 10, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" } },
      import_react.default.createElement("button", { style: btnStyle, disabled: saving || content === null, onClick: save }, saving ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58\uFF08\u81EA\u52A8\u5907\u4EFD\uFF09"),
      import_react.default.createElement("button", {
        style: btnStyle,
        disabled: saving || !data?.backup?.exists,
        title: "\u6062\u590D\u4E0A\u6B21\u4FDD\u5B58\u524D\u7684\u7248\u672C",
        onClick: restore
      }, confirmRestore ? "\u518D\u70B9\u4E00\u6B21\u786E\u8BA4\u6062\u590D" : "\u6062\u590D\u5907\u4EFD"),
      message ? import_react.default.createElement("span", { style: { fontSize: 11, opacity: 0.7 } }, message) : null
    )
  );
}
function ConfigPanel({ state, refresh }) {
  const [projects, setProjects] = (0, import_react.useState)("");
  const [cache, setCache] = (0, import_react.useState)("");
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [message, setMessage] = (0, import_react.useState)("");
  (0, import_react.useEffect)(() => {
    setProjects(state?.roots?.projects ?? "");
    setCache(state?.roots?.cache ?? "");
  }, [state]);
  const save = async () => {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch("/housekeeper/config", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ projects, cache })
      });
      if (!res.ok) throw new Error(`http ${res.status}`);
      setMessage("\u5DF2\u4FDD\u5B58\uFF0C\u91CD\u65B0\u626B\u63CF\u751F\u6548\u3002");
      await refresh();
    } catch (err) {
      setMessage(String(err.message ?? err));
    } finally {
      setBusy(false);
    }
  };
  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    background: "rgba(0,0,0,0.25)",
    color: "inherit",
    border: "1px solid rgba(255,255,255,0.15)",
    borderRadius: 6,
    padding: "6px 10px",
    fontFamily: "Consolas, monospace",
    fontSize: 12,
    marginBottom: 8
  };
  return import_react.default.createElement(
    "div",
    null,
    import_react.default.createElement("label", { style: { fontSize: 11, opacity: 0.7 } }, "\u9879\u76EE\u6839\u76EE\u5F55\uFF08\u626B\u63CF <\u4ED3\u5E93>\\ .tmp\uFF09"),
    import_react.default.createElement("input", { style: inputStyle, value: projects, onChange: (event) => setProjects(event.target.value), spellCheck: false }),
    import_react.default.createElement("label", { style: { fontSize: 11, opacity: 0.7 } }, "\u7F13\u5B58\u6839\u76EE\u5F55\uFF08\u626B\u63CF\u5176\u76F4\u63A5\u5B50\u76EE\u5F55\uFF09"),
    import_react.default.createElement("input", { style: inputStyle, value: cache, onChange: (event) => setCache(event.target.value), spellCheck: false }),
    import_react.default.createElement(
      "div",
      { style: { display: "flex", alignItems: "center", gap: 10 } },
      import_react.default.createElement("button", { style: btnStyle, disabled: busy, onClick: save }, busy ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58\u6839\u76EE\u5F55"),
      message ? import_react.default.createElement("span", { style: { fontSize: 11, opacity: 0.7 } }, message) : null
    )
  );
}
function HousekeeperPanel() {
  const { state, error, refresh } = useHousekeeperState();
  if (error) return import_react.default.createElement("div", { style: { color: "#e08a8a" } }, `\u52A0\u8F7D\u5931\u8D25\uFF1A${error}`);
  if (state === null) return import_react.default.createElement("div", { style: { fontSize: 12, opacity: 0.6 } }, "\u626B\u63CF\u4E2D\u2026");
  return import_react.default.createElement(
    "div",
    { style: { padding: "4px 0" } },
    import_react.default.createElement(
      "section",
      { style: sectionStyle },
      import_react.default.createElement("h3", { style: h3Style }, "\u5DE5\u5177\u94FE\u53F0\u8D26"),
      import_react.default.createElement(ToolchainTable, { inventory: state.inventory })
    ),
    import_react.default.createElement(
      "section",
      { style: sectionStyle },
      import_react.default.createElement("h3", { style: h3Style }, "\u7F13\u5B58\u4E0E\u4E34\u65F6\u76EE\u5F55"),
      import_react.default.createElement(CachePanel, { state, refresh })
    ),
    import_react.default.createElement(
      "section",
      { style: sectionStyle },
      import_react.default.createElement("h3", { style: h3Style }, "\u626B\u63CF\u6839\u76EE\u5F55"),
      import_react.default.createElement(ConfigPanel, { state, refresh })
    ),
    import_react.default.createElement(
      "section",
      { style: sectionStyle },
      import_react.default.createElement("h3", { style: h3Style }, "\u673A\u5668\u89C4\u5219\uFF08AGENTS.md\uFF09"),
      import_react.default.createElement(RulesPanel, null)
    )
  );
}
function apply(ctx) {
  const slots = ctx.slots;
  if (slots === void 0) return;
  slots.inject("settings.plugins.tab", () => slots.register(
    { name: "settings.plugins.tab", id: "housekeeper", order: 500, label: "\u73AF\u5883\u7BA1\u5BB6" },
    () => import_react.default.createElement(HousekeeperPanel)
  ));
}
return module.exports; } });
//# sourceMappingURL=client.js.map
