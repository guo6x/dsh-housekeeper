/**
 * Browser-trust fence for the plugin's loopback HTTP routes.
 *
 * Mirrors the Host / Origin / Sec-Fetch-Site checks DSH applies to /api
 * (packages/client/connection/src/api-request-trust.ts): a loopback
 * remoteAddress alone does not stop a malicious page from reaching
 * 127.0.0.1, nor a DNS-rebinding page whose Host names the attacker domain.
 * A browser fills Host from the URL it believes it is talking to, so the Host
 * fence is the one header rebinding cannot forge; Origin and Sec-Fetch-Site
 * then reject cross-site requests. Non-browser local clients (curl, tests)
 * carry Host but no browser markers and stay allowed.
 */

function header(headers, name) {
  if (headers === undefined || headers === null) return undefined
  const direct = headers[name] ?? headers[name.toLowerCase()]
  if (typeof direct === 'string') return direct
  if (Array.isArray(direct) && typeof direct[0] === 'string') return direct[0]
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() !== name) continue
    if (typeof value === 'string') return value
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0]
  }
  return undefined
}

function parseAuthority(authority, scheme = 'http:') {
  try {
    return new URL(`${scheme}//${authority}`)
  } catch {
    return undefined
  }
}

function isLoopbackHostname(hostname) {
  if (hostname === 'localhost' || hostname === '[::1]') return true
  const parts = hostname.split('.')
  return parts.length === 4
    && parts[0] === '127'
    && parts.every(part => /^\d{1,3}$/.test(part) && Number(part) <= 255)
}

function isBindAddressAuthority(hostUrl, bindHost) {
  if (typeof bindHost !== 'string' || bindHost.length === 0) return false
  const zoneAt = bindHost.indexOf('%')
  const address = zoneAt === -1 ? bindHost : bindHost.slice(0, zoneAt)
  const bindUrl = parseAuthority(address.includes(':') ? `[${address}]` : address)
  return bindUrl !== undefined && bindUrl.hostname === hostUrl.hostname
}

function isSameAuthorityOrigin(origin, host) {
  let originUrl
  try {
    originUrl = new URL(origin)
  } catch {
    return false
  }
  const scheme = originUrl.protocol === 'https:' ? 'https:'
    : originUrl.protocol === 'http:' ? 'http:'
      : undefined
  if (scheme === undefined) return false
  const hostUrl = parseAuthority(host, scheme)
  return hostUrl !== undefined && originUrl.host === hostUrl.host
}

/**
 * Decide whether one plugin HTTP request may run.
 * @param request - Node HTTP request facts (headers, at minimum).
 * @param options - listener bind host and protocol, when available.
 * @returns true only when Host is ours and attached browser markers are same-origin.
 */
export function isTrustedPluginRequest(request, options = {}) {
  const bindHost = options.bindHost
  const protocol = options.protocol === 'https:' ? 'https:' : 'http:'
  const headers = request?.headers
  const host = header(headers, 'host')
  if (host === undefined) return false
  const hostUrl = parseAuthority(host, protocol)
  if (hostUrl === undefined) return false
  if (!isLoopbackHostname(hostUrl.hostname) && !isBindAddressAuthority(hostUrl, bindHost)) return false
  const fetchSite = header(headers, 'sec-fetch-site')
  if (fetchSite !== undefined && fetchSite.toLowerCase() === 'cross-site') return false
  const origin = header(headers, 'origin')
  if (origin === undefined) return true
  return isSameAuthorityOrigin(origin, host)
}
