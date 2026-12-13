/**
 * Produce one self-contained gift that can be opened with a file:// URL.
 * No external servers, fetch calls, streamed tracks or remote font providers.
 */
import { readFile, mkdir, readdir, writeFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { build } from 'vite'

const result = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    copyPublicDir: false,
    cssCodeSplit: false,
    modulePreload: false,
    assetsInlineLimit: 350000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const parts = result.output
const html = parts.find((p) => p.fileName === 'index.html').source
const scripts = parts.filter((p) => p.type === 'chunk')
if (scripts.length !== 1 || scripts[0].dynamicImports.length || scripts[0].imports.length) {
  throw new Error('The offline bundle must contain a single self-contained module')
}
const js = scripts[0].code
let css = parts.find((p) => p.fileName.endsWith('.css')).source
const mime = { '.svg': 'image/svg+xml', '.webp': 'image/webp', '.mp3': 'audio/mpeg' }
const media = {}
for (const file of await readdir('public', { recursive: true })) {
  const type = mime[extname(file)]
  if (!type) continue
  const path = '/' + file.replaceAll('\\', '/')
  const raw = await readFile('public/' + file)
  media[path] = 'data:' + type + ';base64,' + raw.toString('base64')
}
for (const [path, uri] of Object.entries(media)) {
  if (css.includes(path)) {
    css = css.replaceAll(path, uri)
    if (['/art/bg.webp', '/art/mobile.webp', '/art/lake.webp', '/art/lakephone.webp'].includes(path))
      delete media[path]
  }
}
const notice = await readFile('public/credits.txt', 'utf8')
const svg = media['/tree.svg']
delete media['/tree.svg']
const inline = html
  .replace(/<link[^>]+rel="(?:preload|modulepreload)"[^>]*>/gi, '')
  .replace(/<link[^>]+rel="stylesheet"[^>]*>/i, () => '<style>' + css + '</style>')
  .replaceAll('/tree.svg', svg)
  .replace(/<script[^>]+src="[^"]+"[^>]*><\/script>/, '')
  .replace(
    '</body>',
    () =>
      '<script id="licenses" type="text/plain">' +
      notice +
      '</script>\n' +
      '<script type="module">window.noelAssets=' +
      JSON.stringify(media) +
      ';\n' +
      js.replace(/<\/script/gi, '<\\/script') +
      '</script>\n</body>',
  )
if (
  /(?:src|href)="\/(?!\/)|url\(["']?\//.test(inline.split('<script id="licenses"')[0]) ||
  !inline.includes('<style>')
) {
  throw new Error('A resource is still external')
}
await mkdir('outputs', { recursive: true })
const destination = resolve('outputs/Noel.html')
await writeFile(destination, inline, 'utf8')
console.log('Offline HTML', destination, Buffer.byteLength(inline), 'bytes')
