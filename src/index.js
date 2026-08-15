/**
 * dsh-housekeeper host plugin.
 *
 * Environment housekeeper for DeepSeek Harness:
 *  - toolchain probe → inventory table
 *  - agent scratch/cache scan (sizes, mtimes)
 *  - SAFE one-click cleanup (strict whitelist, loopback-only)
 *  - machine rules file ($DSH_HOME/AGENTS.md) view/edit
 *
 * Safety model: deletion is only allowed for paths that satisfy an explicit
 * allow rule (root prefix + segment pattern) AND survive realpath confinement;
 * everything else is rejected. All routes are loopback-only.
 */
import { existsSync } from 'node:fs'
import { readdir, realpath, rm, stat, lstat, readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join, resolve, sep } from 'node:path'
import { homedir, tmpdir } from 'node:os'

export const name = 'dsh-housekeeper'
export const inject = ['webServer']

const LOOPBACKS = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const MAX_RULES_BYTES = 65536
const MAX_WALK_FILES = 4000
const MAX_LIST_ENTRIES = 200

export const DEFAULT_ROOTS = {
  projects: 'D:\\github',
  cache: 'D:\\environment\\cache',
}

export const TOOL_CANDIDATES = [
  {
    name: 'node',
    display: 'Node.js',
    versionArg: ['--version'],
    candidates: [
      'D:\\environment\\node\\node-v22.23.2-win-x64\\node.exe',
      'C:\\Program Files\\nodejs\\node.exe',
    ],
  },
  {
    name: 'pnpm',
    display: 'pnpm',
    versionArg: ['--version'],
    candidates: [
      'D:\\environment\\node\\node-v22.23.2-win-x64\\pnpm.CMD',
      'D:\\environment\\node\\node-v22.23.2-win-x64\\pnpm.cmd',
      'C:\\Program Files\\nodejs\\pnpm.cmd',
    ],
  },
  {
    name: 'git',
    display: 'Git',
    versionArg: ['--version'],
    candidates: [
      'D:\\environment\\Git\\cmd\\git.exe',
      'C:\\Program Files\\Git\\cmd\\git.exe',
    ],
  },
  {
    name: 'gh',
    display: 'GitHub CLI',
    versionArg: ['--version'],
    candidates: [
      'D:\\environment\\github-cli\\bin\\gh.exe',
      'C:\\Program Files\\GitHub CLI\\gh.exe',
    ],
  },
  {
    name: 'ffmpeg',
    display: 'FFmpeg',
    versionArg: ['-version'],
    candidates: [
      'D:\\environment\\ffmpeg\\ffmpeg.exe',
      'C:\\ffmpeg\\bin\\ffmpeg.exe',
    ],
  },
  {
    name: 'edge',
    display: 'Microsoft Edge',
    versionArg: ['--version'],
    candidates: [
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
      'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
      'D:\\environment\\edge\\msedge.exe',
    ],
  },
  {
    name: 'chrome',
    display: 'Google Chrome',
    versionArg: ['--version'],
    candidates: [
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Users\\' + (process.env.USERNAME ?? '') + '\\AppData\\Local\\Google\\Chrome\\Application\\chrome.exe',
    ],
  },
]

function findOnPath(command) {
  try {
    const where = process.platform === 'win32' ? 'where' : 'which'
    const out = execFileSync(where, [command], { stdio: ['ignore', 'pipe', 'ignore'], timeout: 4000, windowsHide: true })
    const line = out.toString('utf8').split(/\r?\n/)[0]?.trim()
    return line && line.length > 0 ? line : null
  } catch {
    return null
  }
}

function readVersion(path, versionArg) {
  try {
    const out = execFileSync(path, versionArg, { stdio: ['ignore', 'pipe', 'pipe'], timeout: 4000, windowsHide: true })
    const text = out.toString('utf8').split(/\r?\n/)[0]?.trim()
    return text && text.length > 0 && text.length < 120 ? text : null
  } catch {
    return null
  }
}

/** Probe the known toolchain. `options.withVersions=false` is pure-fs (sandbox-safe). */
export function probeToolchain(options = {}) {
  const withVersions = options.withVersions ?? true
  const results = []
  for (const tool of TOOL_CANDIDATES) {
    let path = tool.candidates.find(candidate => existsSync(candidate))
    if (path === undefined) path = findOnPath(tool.name)
    const entry = { name: tool.name, display: tool.display, path, version: null }
    if (path !== null && withVersions) entry.version = readVersion(path, tool.versionArg)
    results.push(entry)
  }
  return results
}

async function dirSize(root) {
  let bytes = 0
  let files = 0
  const pending = [root]
  while (pending.length > 0 && files < MAX_WALK_FILES) {
    const dir = pending.pop()
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (files >= MAX_WALK_FILES) break
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        pending.push(full)
      } else {
        files++
        try {
          bytes += (await stat(full)).size
        } catch {}
      }
    }
  }
  return { bytes, files }
}

/**
 * Scan scratch/cache locations. Rules are data, not code:
 *  - projects: every direct child of `projects` root that has a `.tmp` dir
 *  - cache: every direct child of the `cache` root
 * Returns items sorted by bytes desc, capped at MAX_LIST_ENTRIES.
 */
export async function scanCaches(roots = DEFAULT_ROOTS) {
  const items = []
  const isDirectory = async path => {
    try { return (await lstat(path)).isDirectory() && !(await lstat(path)).isSymbolicLink() } catch { return false }
  }
  const push = async (path, source) => {
    const { bytes, files } = await dirSize(path)
    let mtime = null
    try { mtime = (await stat(path)).mtimeMs } catch {}
    items.push({ path, source, bytes, files, mtime })
  }

  try {
    const repos = await readdir(roots.projects, { withFileTypes: true })
    for (const repo of repos) {
      if (!repo.isDirectory() || items.length >= MAX_LIST_ENTRIES) continue
      const tmp = join(roots.projects, repo.name, '.tmp')
      if (await isDirectory(tmp)) await push(tmp, 'project-tmp')
    }
  } catch {}

  try {
    const entries = await readdir(roots.cache, { withFileTypes: true })
    for (const entry of entries) {
      if (items.length >= MAX_LIST_ENTRIES) break
      if (!entry.isDirectory()) continue
      await push(join(roots.cache, entry.name), 'cache')
    }
  } catch {}

  items.sort((a, b) => b.bytes - a.bytes)
  return items
}

/** Confine a path under an allowed root via realpath (anti-symlink escape). */
async function confinedUnder(path, root) {
  const real = await realpath(path).catch(() => null)
  const realRoot = await realpath(root).catch(() => null)
  if (real === null || realRoot === null) return false
  return real === realRoot || real.startsWith(realRoot + sep)
}

/**
 * Deletion whitelist. A path is deletable only when:
 *  - `D:\github\<repo>\.tmp` itself or something under it (one segment depth of repo), or
 *  - directly under `D:\environment\cache\` (a child dir, not the cache root itself)
 */
export async function isCleanable(path, roots = DEFAULT_ROOTS) {
  const normalized = resolve(path)
  const projects = resolve(roots.projects)
  const cache = resolve(roots.cache)

  // project .tmp: D:\github\<repo>\.tmp(|\...)
  const projectTmp = new RegExp(`^${projects.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${sep === '\\' ? '\\\\' : '/'}[^\\\\/]+\\\\?\\.tmp(?:${sep === '\\' ? '\\\\' : '/'}|$)`, 'i')
  const projectTmpRoot = new RegExp(`^${projects.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${sep === '\\' ? '\\\\' : '/'}[^\\\\/]+\\\\?\\.tmp$`, 'i')

  // cache children: D:\environment\cache\<something>
  const cacheChild = new RegExp(`^${cache.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${sep === '\\' ? '\\\\' : '/'}[^\\\\/]+$`, 'i')

  if (projectTmpRoot.test(normalized)) return true
  if (projectTmp.test(normalized)) return confinedUnder(normalized, projects)
  if (cacheChild.test(normalized)) return confinedUnder(normalized, cache)
  return false
}

/** Clean the given paths; each is either removed or reported as rejected. */
export async function cleanPaths(paths, roots = DEFAULT_ROOTS) {
  const removed = []
  const rejected = []
  for (const path of paths) {
    if (typeof path !== 'string' || path.length === 0) {
      rejected.push({ path: String(path), reason: 'invalid path' })
      continue
    }
    if (!await isCleanable(path, roots)) {
      rejected.push({ path, reason: 'not in the cleanup whitelist' })
      continue
    }
    try {
      await rm(path, { recursive: true, force: true })
      removed.push(path)
    } catch (error) {
      rejected.push({ path, reason: String(error.message ?? error) })
    }
  }
  return { removed, rejected }
}

/** The single machine-rules file this plugin touches. */
export function rulesFilePath() {
  return join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'AGENTS.md')
}

function sendJson(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(body)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', chunk => {
      size += chunk.length
      if (size > 131072) {
        reject(new Error('body too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

export function apply(ctx) {
  const webServer = ctx.webServer

  ctx.effect(() => webServer.register({
    kind: 'prefix',
    path: '/housekeeper',
    handler: async (req, res) => {
      const remote = req.socket.remoteAddress ?? ''
      if (!LOOPBACKS.has(remote)) {
        sendJson(res, 403, { error: 'loopback only' })
        return
      }
      const suffix = new URL(req.url ?? '/', 'http://x').pathname.slice('/housekeeper'.length) || '/'
      try {
        if (req.method === 'GET' && suffix === '/state') {
          const [inventory, caches] = await Promise.all([probeToolchain(), scanCaches()])
          sendJson(res, 200, { inventory, caches, roots: DEFAULT_ROOTS })
        } else if (req.method === 'POST' && suffix === '/clean') {
          const body = JSON.parse(await readBody(req) || '{}')
          if (!Array.isArray(body.paths)) {
            sendJson(res, 400, { error: 'paths must be an array' })
            return
          }
          sendJson(res, 200, await cleanPaths(body.paths))
        } else if (req.method === 'GET' && suffix === '/rules') {
          const path = rulesFilePath()
          let content = null
          let mtime = null
          try {
            content = await readFile(path, 'utf8')
            mtime = (await stat(path)).mtimeMs
          } catch {}
          sendJson(res, 200, { path, content, mtime })
        } else if (req.method === 'POST' && suffix === '/rules') {
          const body = JSON.parse(await readBody(req) || '{}')
          if (typeof body.content !== 'string') {
            sendJson(res, 400, { error: 'content must be a string' })
            return
          }
          if (body.content.length > MAX_RULES_BYTES) {
            sendJson(res, 400, { error: `content too large (max ${MAX_RULES_BYTES} bytes)` })
            return
          }
          const path = rulesFilePath()
          await writeFile(path, body.content, 'utf8')
          sendJson(res, 200, { ok: true, path })
        } else {
          sendJson(res, 404, { error: 'no such endpoint' })
        }
      } catch (error) {
        sendJson(res, 500, { error: String(error.message ?? error) })
      }
    },
  }), 'dsh-housekeeper: web routes')
}
