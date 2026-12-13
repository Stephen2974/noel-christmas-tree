import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const html = await readFile('outputs/Noel.html', 'utf8')
const source = html.split('<script type="module">').at(-1).split('</script>')[0]
const header = html.split('<script id="licenses"')[0]
const script = source.slice(source.indexOf(';\n') + 2)
const check = spawnSync(process.execPath, ['--check', '--input-type=module'], {
  input: script,
  encoding: 'utf8',
})
assert.equal(check.status, 0, check.stderr)
assert.doesNotMatch(script, /\bimport\s*\(/)
assert.doesNotMatch(header, /(?:src|href)\s*=\s*"(?!data:)|url\(['"]?(?!data:)[a-zA-Z0-9/]/)
assert.match(header, /data:font\/woff2/)
assert.match(header, /<canvas id="tree"/)
assert.match(header, /<canvas id="constellation"/)
assert.match(header, /id="film-time"/)
assert.match(header, /id="jukebox"/)
const packed = JSON.parse(source.slice('window.noelAssets='.length, source.indexOf(';\n')))
assert.ok(packed['/music/starlight.mp3']?.startsWith('data:audio/mpeg;'))
assert.ok(packed['/art/deer.webp']?.startsWith('data:image/webp;'))
assert.equal(packed['/art/lake.webp'], undefined)
let count = 0
for (const filename of await readdir('public', { recursive: true })) {
  const name = '/' + filename.replaceAll('\\', '/')
  if (!/\.(?:svg|webp|mp3)$/.test(name)) continue
  const file = await readFile('public/' + filename)
  if (packed[name]) {
    const embedded = Buffer.from(packed[name].split(',')[1], 'base64')
    assert.equal(digest(embedded), digest(file), name)
  } else {
    assert.ok(header.includes(file.toString('base64')), name + ' is absent from markup')
  }
  count++
}
assert.equal(count, 33)
console.log(
  'Verified inline script syntax, fonts, and all ' + count + ' images and tracks in the offline file.',
)
