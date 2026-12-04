/**
 * Browser-trust fence for this plugin's loopback HTTP routes.
 *
 * Mirrors the host's /api Host / Origin / Sec-Fetch-Site contract and the
 * separately-proven Pilot helper: loopback is checked from the real socket,
 * the Host authority must match the actual listener port and scheme, and an
 * attached Origin must equal that exact authority. A loopback remoteAddress
 * alone is not treated as trust. This is not authentication against other
 * local programs.
 */

const LOOPBACKS = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

function header(headers, name) {
  if (headers === undefined || headers === null) return undefined
  const value = headers[name] ?? headers[name.toLowerCase()]
  if (typeof value === 'string') return value
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0]
  return undefined
}

/**
 * Decide whether one plugin HTTP request may run.
 * @param request - Node HTTP request (headers and socket facts).
 * @returns true only for a loopback peer with an exact local Host and a
 *   supported same-origin/none browser fetch context.
 */
export function isTrustedPluginRequest(request) {
  const socket = request?.socket
  if (!LOOPBACKS.has(socket?.remoteAddress ?? '')) return false
  const headers = request?.headers
  const host = header(headers, 'host')
  if (typeof host !== 'string' || host !== host.trim() || /[\s,@/\\?#]/.test(host)) return false
  const protocol = socket.encrypted ? 'https:' : 'http:'
  let authority
  try {
    authority = new URL(protocol + '//' + host)
  } catch {
    return false
  }
  if (!LOCAL_HOSTS.has(authority.hostname) || authority.username || authority.password) return false
  const port = Number(authority.port || (protocol === 'https:' ? 443 : 80))
  if (socket.localPort !== undefined && port !== socket.localPort) return false
  const site = header(headers, 'sec-fetch-site')
  if (site !== undefined && site !== 'same-origin' && site !== 'none') return false
  const origin = header(headers, 'origin')
  if (origin !== undefined) {
    if (typeof origin !== 'string') return false
    let source
    try {
      source = new URL(origin)
    } catch {
      return false
    }
    if (origin !== source.origin || source.origin !== authority.origin) return false
  }
  return true
}
