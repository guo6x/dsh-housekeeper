/**
 * dsh-housekeeper core smoke test: probe structure, scan, and the deletion
 * whitelist — all against a throwaway sandbox under .tmp (sandbox-safe: no
 * child-process pipes; version probing is disabled).
 * Run: node tests/core.mjs
 */
import { mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { probeToolchain, scanCaches, isCleanable, cleanPaths } from '../lib/index.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SB = join(ROOT, '.tmp', 'sandbox')
const CACHE = join(SB, 'cache-root')
const ROOTS = { projects: join(SB, 'projects'), cache: CACHE }

rmSync(SB, { recursive: true, force: true })
mkdirSync(join(ROOTS.projects, 'repo1', '.tmp', 'sub'), { recursive: true })
mkdirSync(join(ROOTS.projects, 'repo1', 'src'), { recursive: true })
mkdirSync(join(ROOTS.projects, 'repo2'), { recursive: true })
mkdirSync(join(CACHE, 'foo'), { recursive: true })
writeFileSync(join(ROOTS.projects, 'repo1', '.tmp', 'junk.txt'), 'x'.repeat(2048))
writeFileSync(join(ROOTS.projects, 'repo1', 'src', 'keep.txt'), 'important')
writeFileSync(join(CACHE, 'foo', 'junk.bin'), 'y'.repeat(4096))

let failed = 0
const check = (label, condition, extra = '') => {
  const ok = Boolean(condition)
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${extra ? ` — ${extra}` : ''}`)
}

// 1. toolchain probe (structure only, versions disabled for sandbox safety)
const inventory = probeToolchain({ withVersions: false })
check('probe: 7 tools listed', inventory.length === 7, `${inventory.length} tools`)
check('probe: entries shaped', inventory.every(tool => tool.name && 'path' in tool && 'version' in tool))
check('probe: node found on this machine', inventory.find(tool => tool.name === 'node')?.path !== null)

// 2. deletion whitelist
const tmp = join(ROOTS.projects, 'repo1', '.tmp')
const tmpSub = join(ROOTS.projects, 'repo1', '.tmp', 'sub')
const escapePath = join(ROOTS.projects, 'repo1', '.tmp', '..', 'src') // resolves to repo1/src
check('cleanable: project .tmp', await isCleanable(tmp, ROOTS))
check('cleanable: inside project .tmp', await isCleanable(tmpSub, ROOTS))
check('NOT cleanable: .. escape', !await isCleanable(escapePath, ROOTS), escapePath)
check('NOT cleanable: src dir', !await isCleanable(join(ROOTS.projects, 'repo1', 'src'), ROOTS))
check('NOT cleanable: repo root', !await isCleanable(join(ROOTS.projects, 'repo1'), ROOTS))
check('NOT cleanable: projects root', !await isCleanable(ROOTS.projects, ROOTS))
check('cleanable: cache child', await isCleanable(join(CACHE, 'foo'), ROOTS))
check('NOT cleanable: cache root itself', !await isCleanable(CACHE, ROOTS))
check('NOT cleanable: outside everything', !await isCleanable('C:\\Windows\\Temp', ROOTS))
check('NOT cleanable: fake .tmp sibling', !await isCleanable(join(ROOTS.projects, 'repo1', 'src', '.tmp'), ROOTS))

// 3. scan
const caches = await scanCaches(ROOTS)
check('scan: finds project .tmp', caches.some(item => item.path === tmp), JSON.stringify(caches.map(c => c.path)))
check('scan: finds cache child', caches.some(item => item.path === join(CACHE, 'foo')))
check('scan: sizes positive', caches.every(item => item.bytes > 0), JSON.stringify(caches.map(c => c.bytes)))
check('scan: sorted desc', caches.every((item, i) => i === 0 || caches[i - 1].bytes >= item.bytes))

// 4. clean with whitelist enforcement
const outcome = await cleanPaths([
  tmp,
  join(CACHE, 'foo'),
  join(ROOTS.projects, 'repo1', 'src'), // must be rejected
  'C:\\Windows\\Temp', // must be rejected
], ROOTS)
check('clean: removed 2', outcome.removed.length === 2, JSON.stringify(outcome.removed))
check('clean: rejected 2', outcome.rejected.length === 2, JSON.stringify(outcome.rejected.map(r => r.reason)))
check('clean: junk.txt gone', !existsSync(join(ROOTS.projects, 'repo1', '.tmp', 'junk.txt')))
check('clean: keep.txt survives', existsSync(join(ROOTS.projects, 'repo1', 'src', 'keep.txt')))

rmSync(SB, { recursive: true, force: true })
console.log(`\n${failed === 0 ? 'ALL PASS' : `${failed} FAILURES`}`)
process.exit(failed === 0 ? 0 : 1)
