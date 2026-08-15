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
function fmtBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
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
function CachePanel({ state, refresh }) {
  const [checked, setChecked] = (0, import_react.useState)(/* @__PURE__ */ new Set());
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [result, setResult] = (0, import_react.useState)(null);
  const toggle = (path) => {
    const next = new Set(checked);
    if (next.has(path)) next.delete(path);
    else next.add(path);
    setChecked(next);
  };
  const runClean = async () => {
    const paths = [...checked];
    if (paths.length === 0) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/housekeeper/clean", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ paths })
      });
      if (!res.ok) throw new Error(`http ${res.status}`);
      const outcome = await res.json();
      setResult(outcome);
      setChecked(/* @__PURE__ */ new Set());
      await refresh();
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
        caches.map((item) => import_react.default.createElement(
          "tr",
          { key: item.path },
          import_react.default.createElement(
            "td",
            { style: { ...cellStyle, width: 28 } },
            import_react.default.createElement("input", { type: "checkbox", checked: checked.has(item.path), onChange: () => toggle(item.path) })
          ),
          import_react.default.createElement(
            "td",
            { style: cellStyle },
            import_react.default.createElement("span", { style: monoStyle }, item.path)
          ),
          import_react.default.createElement("td", { style: { ...cellStyle, width: 90 } }, fmtBytes(item.bytes)),
          import_react.default.createElement("td", { style: { ...cellStyle, width: 70 } }, `${item.files} \u6587\u4EF6`),
          import_react.default.createElement("td", { style: { ...cellStyle, width: 110 }, title: item.source }, item.source === "cache" ? "\u8DE8\u9879\u76EE\u7F13\u5B58" : "\u9879\u76EE\u4E34\u65F6")
        ))
      )
    ),
    import_react.default.createElement(
      "div",
      { style: { marginTop: 10, display: "flex", alignItems: "center", gap: 10 } },
      import_react.default.createElement("button", {
        style: dangerBtnStyle,
        disabled: busy || checked.size === 0,
        title: "\u6E05\u7406\u9009\u4E2D\u76EE\u5F55",
        onClick: runClean
      }, `\u6E05\u7406\u9009\u4E2D\uFF08${checked.size} \u9879 / ${fmtBytes(total)}\uFF09`),
      import_react.default.createElement("span", { style: { fontSize: 11, opacity: 0.6 } }, "\u53EA\u5141\u8BB8\u5220\u9664\u767D\u540D\u5355\u5185\u7684\u9879\u76EE .tmp \u4E0E\u7F13\u5B58\u76EE\u5F55"),
      result ? import_react.default.createElement(
        "span",
        { style: { fontSize: 11, color: result.error ? "#e08a8a" : "#8ad08a" } },
        result.error ?? `\u5DF2\u5220\u9664 ${result.removed?.length ?? 0} \u9879\uFF0C\u62D2\u7EDD ${result.rejected?.length ?? 0} \u9879`
      ) : null
    )
  );
}
function RulesPanel() {
  const [content, setContent] = (0, import_react.useState)(null);
  const [path, setPath] = (0, import_react.useState)("");
  const [saving, setSaving] = (0, import_react.useState)(false);
  const [message, setMessage] = (0, import_react.useState)("");
  (0, import_react.useEffect)(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/housekeeper/rules", { cache: "no-store" });
        if (!res.ok) throw new Error(`http ${res.status}`);
        const data = await res.json();
        if (!alive) return;
        setContent(data.content ?? "");
        setPath(data.path);
        if (data.content === null) setMessage("\u89C4\u5219\u6587\u4EF6\u8FD8\u4E0D\u5B58\u5728\uFF0C\u4FDD\u5B58\u540E\u5C06\u521B\u5EFA\u3002");
      } catch (err) {
        if (alive) setMessage(String(err.message ?? err));
      }
    })();
    return () => {
      alive = false;
    };
  }, []);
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
      setMessage("\u5DF2\u4FDD\u5B58\uFF0Cagent \u4F1A\u8BDD\u5B9E\u65F6\u751F\u6548\u3002");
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
      { style: { fontSize: 11, opacity: 0.65, marginBottom: 8 } },
      import_react.default.createElement("span", { style: monoStyle }, path || "AGENTS.md")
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
      { style: { marginTop: 10, display: "flex", alignItems: "center", gap: 10 } },
      import_react.default.createElement("button", { style: btnStyle, disabled: saving || content === null, onClick: save }, saving ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58"),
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
