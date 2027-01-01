import http from 'node:http'
import { isIPv4 } from 'node:net'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'

const [, , camera, lan] = process.argv
const privateIP = (ip) =>
  isIPv4(ip || '') && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
if (!privateIP(camera) || (lan && !privateIP(lan))) {
  console.error('Usage: node library/server.mjs CAMERA_IP [COMPUTER_LAN_IP]')
  process.exit(1)
}
const assets = new Map(
  [
    'index.html',
    'player.js',
    'player.css',
    '../web/style.css',
    '../web/theme.js',
    '../web/favicon.svg',
    '../web/bee.png',
  ].map((file) => [file.split('/').pop(), readFileSync(new URL(file, import.meta.url))]),
)
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  svg: 'image/svg+xml',
  png: 'image/png',
}
const origin = 'http://' + camera + ':5000'
const port = 8789
let clips = new Set()

function start(host, prefix) {
  const address = host + ':' + port
  http
    .createServer(async (req, res) => {
      res.setHeader('Cache-Control', 'private, no-store')
      res.setHeader('Referrer-Policy', 'no-referrer')
      res.setHeader(
        'Content-Security-Policy',
        "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'",
      )
      res.setHeader('X-Content-Type-Options', 'nosniff')
      function fail(code) {
        res.writeHead(code)
        res.end()
      }
      if (
        req.headers.host !== address ||
        !req.url.startsWith(prefix) ||
        !['GET', 'HEAD'].includes(req.method) ||
        (req.headers.origin && req.headers.origin !== 'http://' + address) ||
        (['cross-site', 'same-site'].includes(req.headers['sec-fetch-site']) &&
          req.headers['sec-fetch-mode'] !== 'navigate')
      )
        return fail(403)
      const path = req.url.slice(prefix.length) || 'index.html'
      if (assets.has(path)) {
        res.setHeader('Content-Type', types[path.split('.').pop()])
        return res.end(assets.get(path))
      }
      if (path === 'index.json') {
        try {
          const r = await fetch(origin + '/api/1/recordings/video/query-by-timestamp-ms', {
            redirect: 'error',
            // Large camera indexes can take more than 15 seconds to return.
            signal: AbortSignal.timeout(45000),
          })
          if (!r.ok) return fail(502)
          const data = await r.json()
          const files = data.files ?? data.videos.map((v) => v.filepath)
          if (!Array.isArray(files)) return fail(502)
          clips = new Set(
            files
              .filter((f) => typeof f === 'string' && /^\/data\/video\/[\w-]+\.mp4$/.test(f))
              .map((f) => f.split('/').pop()),
          )
          res.setHeader('Content-Type', 'application/json')
          return res.end(JSON.stringify([...clips]))
        } catch {
          return fail(502)
        }
      }
      const name = path.slice(6)
      if (!path.startsWith('video/') || !clips.has(name)) return fail(404)
      const range = req.headers.range
      if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return fail(416)
      const upstream = http.request(
        origin + '/video/' + name,
        { method: req.method, headers: range ? { range } : {} },
        (stream) => {
          if (![200, 206].includes(stream.statusCode)) {
            stream.resume()
            return fail(stream.statusCode === 416 ? 416 : 404)
          }
          res.setHeader('Content-Type', 'video/mp4')
          for (const h of ['content-length', 'content-range', 'accept-ranges']) {
            if (stream.headers[h]) res.setHeader(h, stream.headers[h])
          }
          res.writeHead(stream.statusCode)
          stream.on('error', () => res.destroy())
          stream.pipe(res)
        },
      )
      upstream.setTimeout(20000, () => upstream.destroy())
      upstream.on('error', () => (res.headersSent ? res.destroy() : fail(502)))
      res.on('close', () => upstream.destroy())
      upstream.end()
    })
    .on('error', (e) => console.error(address, e.message))
    .listen(port, host, () => console.log('Bee Tools library   http://' + address + prefix))
}
start('127.0.0.1', '/')
if (lan) start(lan, '/' + randomBytes(24).toString('hex') + '/')
