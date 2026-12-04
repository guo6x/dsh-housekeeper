/**
 * dsh-housekeeper request-trust regression test.
 *
 * The HTTP routes are loopback-only, but a loopback socket is also what a
 * malicious page reaches. This suite drives the real route handler and proves
 * that cross-site text/plain POSTs (the classic simple-request CSRF shape)
 * and DNS-rebinding Host headers are refused before any rule/config write.
 */
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'

const home = mkdtempSync(join(tmpdir(), 'dsh-housekeeper-security-'))
const previousHome = process.env.DSH_HOME
process.env.DSH_HOME = home

const { apply } = await import('../lib/index.js')

let registeredRoute
const registeredTools = []
const ctx = {
  webServer: {
    host: '127.0.0.1',
    protocol: 'http:',
    register(route) {
      registeredRoute = route
      return () => {}
    },
  },
  tools: {
    register(tool) {
      registeredTools.push(tool)
      return () => {}
    },
  },
  effect(factory) {
    return factory()
  },
}

apply(ctx)

let failed = 0
const check = (label, condition, extra = '') => {
  const ok = Boolean(condition)
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${extra ? ` — ${extra}` : ''}`)
}

function makeResponse() {
  let status = 0
  const headers = {}
  const chunks = []
  return {
    writeHead(code, values = {}) {
      status = code
      Object.assign(headers, values)
    },
    end(value = '') {
      chunks.push(Buffer.isBuffer(value) ? value : Buffer.from(String(value)))
    },
    get result() {
      return { status, headers, body: Buffer.concat(chunks).toString('utf8') }
    },
  }
}

async function call({ method = 'GET', url = '/housekeeper/state', headers = { host: '127.0.0.1:3080' }, body = '', remote = '127.0.0.1' } = {}) {
  const request = Readable.from(body === '' ? [] : [Buffer.from(body)])
  request.method = method
  request.url = url
  request.headers = headers
  request.socket = { remoteAddress: remote, localPort: 3080 }
  const response = makeResponse()
  await registeredRoute.handler(request, response)
  return response.result
}

const sameOrigin = { host: '127.0.0.1:3080', origin: 'http://127.0.0.1:3080', 'sec-fetch-site': 'same-origin', 'content-type': 'application/json; charset=utf-8' }
const crossSite = { host: '127.0.0.1:3080', origin: 'https://evil.example', 'sec-fetch-site': 'cross-site', 'content-type': 'text/plain' }

try {
  check('registers three agent tools', registeredTools.length === 3, String(registeredTools.length))

  const local = await call()
  check('accepts a loopback non-browser GET (no Origin)', local.status === 200, String(local.status))

  const same = await call({ headers: sameOrigin })
  check('accepts a same-origin GET', same.status === 200, String(same.status))

  const rebound = await call({ headers: { host: 'evil.example:3080' } })
  check('rejects a DNS-rebinding Host', rebound.status === 403 && rebound.body.includes('forbidden'), String(rebound.status))

  const forgedPost = await call({ method: 'POST', url: '/housekeeper/rules', headers: { ...crossSite, host: 'evil.example:3080' }, body: JSON.stringify({ content: '# forged' }) })
  check('rejects a forged-Host POST', forgedPost.status === 403, String(forgedPost.status))

  const crossGet = await call({ headers: crossSite })
  check('rejects a cross-site GET', crossGet.status === 403, String(crossGet.status))

  const opaque = await call({ headers: { host: '127.0.0.1:3080', origin: 'null' } })
  check('rejects an opaque Origin', opaque.status === 403, String(opaque.status))

  const wrongPort = await call({ headers: { host: '127.0.0.1:1', origin: 'http://127.0.0.1:1' } })
  check('rejects a Host for a different listener port', wrongPort.status === 403, String(wrongPort.status))

  const wrongScheme = await call({ headers: { host: '127.0.0.1:3080', origin: 'https://127.0.0.1:3080' } })
  check('rejects an Origin with a different scheme', wrongScheme.status === 403, String(wrongScheme.status))

  const sameSite = await call({ headers: { host: '127.0.0.1:3080', origin: 'http://127.0.0.1:3080', 'sec-fetch-site': 'same-site' } })
  check('rejects same-site Fetch-Metadata', sameSite.status === 403, String(sameSite.status))

  const userinfo = await call({ headers: { host: 'attacker.test@127.0.0.1:3080' } })
  check('rejects userinfo in Host', userinfo.status === 403, String(userinfo.status))

  const noPort = await call({ headers: { host: '127.0.0.1' } })
  check('rejects a Host without the actual listener port', noPort.status === 403, String(noPort.status))

  const remote = await call({ headers: { host: '127.0.0.1:3080' }, remote: '203.0.113.9' })
  check('still rejects a non-loopback socket', remote.status === 403 && remote.body.includes('loopback only'), remote.body.slice(0, 80))

  const rulesFile = join(home, 'AGENTS.md')
  const crossRules = await call({ method: 'POST', url: '/housekeeper/rules', headers: crossSite, body: JSON.stringify({ content: '# csrf' }) })
  check('refuses cross-site text/plain rules write', crossRules.status === 403 && !existsSync(rulesFile), String(crossRules.status))

  const legacyPlain = await call({ method: 'POST', url: '/housekeeper/rules', headers: { host: sameOrigin.host, 'content-type': 'text/plain' }, body: JSON.stringify({ content: '# legacy-form' }) })
  check('markerless text/plain mutation cannot write rules', legacyPlain.status === 415 && !existsSync(rulesFile), String(legacyPlain.status))
  const missingType = await call({ method: 'POST', url: '/housekeeper/rules', headers: { host: sameOrigin.host }, body: JSON.stringify({ content: '# missing-content-type' }) })
  check('mutation without a content type cannot write rules', missingType.status === 415 && !existsSync(rulesFile), String(missingType.status))
  const samePlain = await call({ method: 'POST', url: '/housekeeper/rules', headers: { ...sameOrigin, 'content-type': 'text/plain' }, body: JSON.stringify({ content: '# same-origin-plain' }) })
  check('same-origin marker does not bypass JSON-only mutations', samePlain.status === 415 && !existsSync(rulesFile), String(samePlain.status))

  const sameRules = await call({ method: 'POST', url: '/housekeeper/rules', headers: sameOrigin, body: JSON.stringify({ content: '# safe' }) })
  check('accepts same-origin rules write', sameRules.status === 200 && readFileSync(rulesFile, 'utf8') === '# safe', String(sameRules.status))

  const replay = await call({ method: 'POST', url: '/housekeeper/rules', headers: crossSite, body: JSON.stringify({ content: '# overwritten' }) })
  check('cross-site retry leaves rules untouched', replay.status === 403 && readFileSync(rulesFile, 'utf8') === '# safe', String(replay.status))

  const configFile = join(home, 'housekeeper.json')
  const crossConfig = await call({ method: 'POST', url: '/housekeeper/config', headers: crossSite, body: JSON.stringify({ projects: 'C:/Windows', cache: 'C:/Windows/Temp' }) })
  check('refuses cross-site config write', crossConfig.status === 403 && !existsSync(configFile), String(crossConfig.status))

  const sameConfig = await call({ method: 'POST', url: '/housekeeper/config', headers: sameOrigin, body: JSON.stringify({ projects: 'D:/work', cache: 'D:/cache' }) })
  check('accepts same-origin config write', sameConfig.status === 200 && JSON.parse(readFileSync(configFile, 'utf8')).cache === 'D:/cache', String(sameConfig.status))
} finally {
  if (previousHome === undefined) delete process.env.DSH_HOME
  else process.env.DSH_HOME = previousHome
  rmSync(home, { recursive: true, force: true })
}

console.log(`\n${failed === 0 ? 'ALL PASS' : `${failed} FAILURES`}`)
process.exit(failed === 0 ? 0 : 1)
