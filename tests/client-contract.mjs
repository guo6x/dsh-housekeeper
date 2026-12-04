/**
 * dsh-housekeeper client registration contract.
 *
 * The current host renders the panel through Settings -> 内置插件 ->
 * settings.plugins.tab. This test pins that registration (and the client's
 * slots service declaration) so a future client refactor cannot silently drop
 * the only reachable entry.
 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const source = await readFile(new URL('../src/client/index.jsx', import.meta.url), 'utf8')
assert.match(source, /settings\.plugins\.tab/)
assert.match(source, /id: 'housekeeper'/)
assert.match(source, /label: '环境管家'/)

let entry
globalThis.window = {
  __ModuleLoader__: {
    load(value) { entry = value },
  },
}

await import(`${pathToFileURL('lib/client.js').href}?client-contract=${Date.now()}`)
assert.equal(entry?.id, 'dsh-housekeeper')

const react = {
  createElement(type, props, ...children) {
    return { type, props: { ...(props ?? {}), children } }
  },
  useEffect() {},
  useState(initial) { return [initial, () => {}] },
}
const client = entry.factory(name => {
  if (name === 'react') return react
  throw new Error('unexpected client dependency: ' + name)
})

assert.deepEqual(client.inject, ['slots'])

const registrations = []
const disposers = []
client.apply({
  slots: {
    inject(slot, mount) {
      registrations.push({ kind: 'inject', slot })
      disposers.push(mount())
      return () => {}
    },
    register(definition, render) {
      registrations.push({ kind: 'register', slot: definition.name, id: definition.id, label: definition.label, order: definition.order })
      assert.equal(typeof render, 'function')
      return () => {}
    },
  },
})

assert.deepEqual(registrations, [
  { kind: 'inject', slot: 'settings.plugins.tab' },
  { kind: 'register', slot: 'settings.plugins.tab', id: 'housekeeper', label: '环境管家', order: 500 },
])
for (const dispose of disposers) if (typeof dispose === 'function') dispose()

console.log('PASS  client registers Settings -> 内置插件 -> 环境管家 tab')
