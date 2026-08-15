/**
 * dsh-housekeeper client: 环境管家 settings tab.
 * Same-origin fetch to /housekeeper/* (no RPC bridge).
 */
import React, { useCallback, useEffect, useState } from 'react'

export const name = 'dsh-housekeeper'
export const inject = ['slots']

const sectionStyle = {
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: 10,
  padding: '12px 14px',
  marginBottom: 12,
}
const h3Style = { margin: '0 0 10px', fontSize: 14, fontWeight: 700 }
const tableStyle = { width: '100%', borderCollapse: 'collapse', fontSize: 12 }
const cellStyle = { padding: '4px 8px', borderBottom: '1px solid rgba(255,255,255,0.08)', textAlign: 'left' }
const monoStyle = { fontFamily: 'Consolas, monospace', fontSize: 11, opacity: 0.85 }
const btnStyle = {
  background: 'rgba(255,255,255,0.12)',
  color: 'inherit',
  border: '1px solid rgba(255,255,255,0.2)',
  borderRadius: 6,
  padding: '5px 12px',
  cursor: 'pointer',
  fontSize: 12,
}
const dangerBtnStyle = { ...btnStyle, background: 'rgba(220,80,70,0.25)', borderColor: 'rgba(220,80,70,0.5)' }

function fmtBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

function useHousekeeperState() {
  const [state, setState] = useState(null)
  const [error, setError] = useState('')
  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/housekeeper/state', { cache: 'no-store' })
      if (!res.ok) throw new Error(`http ${res.status}`)
      setState(await res.json())
      setError('')
    } catch (err) {
      setError(String(err.message ?? err))
    }
  }, [])
  useEffect(() => { refresh() }, [refresh])
  return { state, error, refresh }
}

function ToolchainTable({ inventory }) {
  if (!inventory?.length) return React.createElement('div', null, '暂无数据')
  return React.createElement('table', { style: tableStyle },
    React.createElement('tbody', null,
      inventory.map(tool => React.createElement('tr', { key: tool.name },
        React.createElement('td', { style: { ...cellStyle, width: 130 } }, tool.display),
        React.createElement('td', { style: cellStyle },
          tool.path
            ? React.createElement('span', { style: monoStyle }, tool.path)
            : React.createElement('span', { style: { opacity: 0.5 } }, '未找到')),
        React.createElement('td', { style: { ...cellStyle, width: 220 } },
          tool.version
            ? React.createElement('span', { style: monoStyle }, tool.version)
            : React.createElement('span', { style: { opacity: 0.4 } }, '—')),
      ))))
}

function CachePanel({ state, refresh }) {
  const [checked, setChecked] = useState(new Set())
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  const toggle = path => {
    const next = new Set(checked)
    if (next.has(path)) next.delete(path)
    else next.add(path)
    setChecked(next)
  }

  const runClean = async () => {
    const paths = [...checked]
    if (paths.length === 0) return
    setBusy(true)
    setResult(null)
    try {
      const res = await fetch('/housekeeper/clean', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ paths }),
      })
      if (!res.ok) throw new Error(`http ${res.status}`)
      const outcome = await res.json()
      setResult(outcome)
      setChecked(new Set())
      await refresh()
    } catch (err) {
      setResult({ error: String(err.message ?? err) })
    } finally {
      setBusy(false)
    }
  }

  const caches = state?.caches ?? []
  if (caches.length === 0) {
    return React.createElement('div', { style: { fontSize: 12, opacity: 0.6 } }, '没扫到可清理的缓存目录，很干净。')
  }
  const total = caches.reduce((sum, item) => sum + item.bytes, 0)

  return React.createElement('div', null,
    React.createElement('table', { style: tableStyle },
      React.createElement('tbody', null,
        caches.map(item => React.createElement('tr', { key: item.path },
          React.createElement('td', { style: { ...cellStyle, width: 28 } },
            React.createElement('input', { type: 'checkbox', checked: checked.has(item.path), onChange: () => toggle(item.path) })),
          React.createElement('td', { style: cellStyle },
            React.createElement('span', { style: monoStyle }, item.path)),
          React.createElement('td', { style: { ...cellStyle, width: 90 } }, fmtBytes(item.bytes)),
          React.createElement('td', { style: { ...cellStyle, width: 70 } }, `${item.files} 文件`),
          React.createElement('td', { style: { ...cellStyle, width: 110 }, title: item.source }, item.source === 'cache' ? '跨项目缓存' : '项目临时'),
        ))))
    ,
    React.createElement('div', { style: { marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 } },
      React.createElement('button', {
        style: dangerBtnStyle,
        disabled: busy || checked.size === 0,
        title: '清理选中目录',
        onClick: runClean,
      }, `清理选中（${checked.size} 项 / ${fmtBytes(total)}）`),
      React.createElement('span', { style: { fontSize: 11, opacity: 0.6 } }, '只允许删除白名单内的项目 .tmp 与缓存目录'),
      result
        ? React.createElement('span', { style: { fontSize: 11, color: result.error ? '#e08a8a' : '#8ad08a' } },
            result.error ?? `已删除 ${result.removed?.length ?? 0} 项，拒绝 ${result.rejected?.length ?? 0} 项`)
        : null,
    ),
  )
}

function RulesPanel() {
  const [content, setContent] = useState(null)
  const [path, setPath] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const res = await fetch('/housekeeper/rules', { cache: 'no-store' })
        if (!res.ok) throw new Error(`http ${res.status}`)
        const data = await res.json()
        if (!alive) return
        setContent(data.content ?? '')
        setPath(data.path)
        if (data.content === null) setMessage('规则文件还不存在，保存后将创建。')
      } catch (err) {
        if (alive) setMessage(String(err.message ?? err))
      }
    })()
    return () => { alive = false }
  }, [])

  const save = async () => {
    setSaving(true)
    setMessage('')
    try {
      const res = await fetch('/housekeeper/rules', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      if (!res.ok) throw new Error(`http ${res.status}`)
      setMessage('已保存，agent 会话实时生效。')
    } catch (err) {
      setMessage(String(err.message ?? err))
    } finally {
      setSaving(false)
    }
  }

  return React.createElement('div', null,
    React.createElement('div', { style: { fontSize: 11, opacity: 0.65, marginBottom: 8 } },
      React.createElement('span', { style: monoStyle }, path || 'AGENTS.md')),
    React.createElement('textarea', {
      value: content ?? '',
      onChange: event => setContent(event.target.value),
      spellCheck: false,
      style: {
        width: '100%',
        minHeight: 260,
        boxSizing: 'border-box',
        background: 'rgba(0,0,0,0.25)',
        color: 'inherit',
        border: '1px solid rgba(255,255,255,0.15)',
        borderRadius: 8,
        padding: 10,
        fontFamily: 'Consolas, monospace',
        fontSize: 12,
        resize: 'vertical',
      },
    }),
    React.createElement('div', { style: { marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 } },
      React.createElement('button', { style: btnStyle, disabled: saving || content === null, onClick: save }, saving ? '保存中…' : '保存'),
      message ? React.createElement('span', { style: { fontSize: 11, opacity: 0.7 } }, message) : null,
    ),
  )
}

function HousekeeperPanel() {
  const { state, error, refresh } = useHousekeeperState()
  if (error) return React.createElement('div', { style: { color: '#e08a8a' } }, `加载失败：${error}`)
  if (state === null) return React.createElement('div', { style: { fontSize: 12, opacity: 0.6 } }, '扫描中…')
  return React.createElement('div', { style: { padding: '4px 0' } },
    React.createElement('section', { style: sectionStyle },
      React.createElement('h3', { style: h3Style }, '工具链台账'),
      React.createElement(ToolchainTable, { inventory: state.inventory }),
    ),
    React.createElement('section', { style: sectionStyle },
      React.createElement('h3', { style: h3Style }, '缓存与临时目录'),
      React.createElement(CachePanel, { state, refresh }),
    ),
    React.createElement('section', { style: sectionStyle },
      React.createElement('h3', { style: h3Style }, '机器规则（AGENTS.md）'),
      React.createElement(RulesPanel, null),
    ),
  )
}

export function apply(ctx) {
  const slots = ctx.slots
  if (slots === undefined) return
  slots.inject('settings.plugins.tab', () => slots.register(
    { name: 'settings.plugins.tab', id: 'housekeeper', order: 500, label: '环境管家' },
    () => React.createElement(HousekeeperPanel),
  ))
}
