/**
 * Real-socket request-fence regression for dsh-housekeeper.
 *
 * The route handler runs behind a real node:http listener, so the helper sees
 * an actual localPort and http scheme. Native no-Origin requests are accepted;
 * a Host that does not name this exact authority, a cross-scheme Origin, a
 * same-site Fetch-Metadata value, and userinfo in Host are refused.
 */
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROUTE = '/housekeeper/config'
const home = mkdtempSync(join(tmpdir(), 'dsh-housekeeper-socket-fence-'))
const previousHome = process.env.DSH_HOME
process.env.DSH_HOME = home

const { apply } = await import('../lib/index.js')
let route
const effects = []
apply({
  webServer: {
    register(value) { route = value; return () => {} },
  },
  tools: { register() { return () => {} } },
  effect(factory) { const dispose = factory(); effects.push(dispose); return dispose },
})

const server = http.createServer((request, response) => route.handler(request, response))
await new Promise((resolve, reject) => {
  server.once('error', reject)
  server.listen(0, '127.0.0.1', resolve)
})
const port = server.address().port
let failed = 0
const check = (label, condition, extra = '') => {
  const ok = Boolean(condition)
  if (!ok) failed++
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + label + (extra ? ' — ' + extra : ''))
}

function request(headers) {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path: ROUTE,
      method: 'GET',
      headers: { Host: '127.0.0.1:' + port, ...headers },
    }, response => {
      let body = ''
      response.setEncoding('utf8')
      response.on('data', chunk => { body += chunk })
      response.on('end', () => resolve({ status: response.statusCode, body }))
    })
    req.once('error', reject)
    req.end()
  })
}

try {
  const native = await request({})
  check('native no-Origin loopback request', native.status === 200, String(native.status))

  const same = await request({ Origin: 'http://127.0.0.1:' + port, 'Sec-Fetch-Site': 'same-origin' })
  check('exact same-origin request', same.status === 200, String(same.status))

  const localhost = await request({ Host: 'localhost:' + port, Origin: 'http://localhost:' + port, 'Sec-Fetch-Site': 'same-origin' })
  check('localhost exact authority', localhost.status === 200, String(localhost.status))

  const wrongPort = await request({ Host: '127.0.0.1:1', Origin: 'http://127.0.0.1:1' })
  check('wrong listener port refused', wrongPort.status === 403, String(wrongPort.status))

  const wrongScheme = await request({ Origin: 'https://127.0.0.1:' + port })
  check('wrong Origin scheme refused', wrongScheme.status === 403, String(wrongScheme.status))

  const sameSite = await request({ Origin: 'http://127.0.0.1:' + port, 'Sec-Fetch-Site': 'same-site' })
  check('same-site is not same-origin', sameSite.status === 403, String(sameSite.status))

  const userinfo = await request({ Host: 'attacker.test@127.0.0.1:' + port })
  check('userinfo in Host refused', userinfo.status === 403, String(userinfo.status))

  const noPort = await request({ Host: '127.0.0.1' })
  check('Host without the actual port refused', noPort.status === 403, String(noPort.status))
} finally {
  await new Promise(resolve => server.close(resolve))
  for (const dispose of effects.reverse()) dispose?.()
  if (previousHome === undefined) delete process.env.DSH_HOME
  else process.env.DSH_HOME = previousHome
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
}

console.log('')
console.log(failed === 0 ? 'ALL PASS' : failed + ' FAILURES')
process.exit(failed === 0 ? 0 : 1)
