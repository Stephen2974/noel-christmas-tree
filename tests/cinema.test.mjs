import { test } from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { growTree, layout, project } from '../src/scene/model.ts'
import { Sequence } from '../src/cinema/sequence.ts'
import { shells } from '../src/cinema/fireworks.ts'
import { Lens, arrival, bells, cameraAt, cuts, diskMix, insideTree } from '../src/cinema/timing.ts'

test('Starlight accents and camera beats stay on the same timeline', () => {
  assert.deepEqual(bells, [0.74, 1.58, 2.405, 3.24])
  assert.deepEqual(cuts, {
    dive: 4,
    blasts: [6.5, 7.4375, 8.375],
    emerge: 9,
    crown: 10.25,
    wide: 11.5,
    river: 16.5,
    frost: 17.75,
    star: 19.625,
    return: 21.5,
    end: 24,
  })
  assert.deepEqual(
    shells.slice(0, 3).map((s) => s.start),
    cuts.blasts,
  )
  assert.ok(statSync('public/music/starlight.mp3').size > 800000)
  for (const name of ['lake', 'lakephone', 'deer'])
    assert.ok(statSync(`public/art/${name}.webp`).size > 45000)
  assert.equal(arrival(22), 0)
  assert.equal(arrival(cuts.end), 1)
  assert.equal(diskMix(cuts.wide), 0)
  assert.equal(diskMix(cuts.frost), 1)
  assert.equal(diskMix(cuts.star), 1)
  assert.equal(diskMix(cuts.end), 0)
  for (const hit of cuts.blasts) assert.equal(insideTree(hit), 1)
})

test('The camera accelerates from the lake into the fir and clears the crown without jumping', () => {
  const speed = (t) => Math.abs(cameraAt(t + 0.01).distance - cameraAt(t - 0.01).distance) / 0.02
  assert.ok(speed(4.63) > speed(2) * 10)
  assert.ok(cameraAt(7.5).distance < 0.3)
  assert.ok(cameraAt(7.5).pitch > 1.4)
  assert.ok(cameraAt(9.05).altitude > 7.65)
  assert.ok(cameraAt(12.6).distance > 17)
  let prior = cameraAt(0)
  for (let n = 1; n <= cuts.end * 120; n++) {
    const c = cameraAt(n / 120)
    assert.ok(c.distance > 0.18 && c.lens > 0.7)
    for (const key in c) assert.ok(Math.abs(c[key] - prior[key]) < 0.1, key + ' at frame ' + n)
    prior = c
  }
})

test('The film star lands on the interactive star in both portrait and landscape', () => {
  const lens = new Lens()
  const star = growTree().pendants.find((p) => p.shape === 'topper')
  for (const [w, h] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [768, 1024],
    [1280, 720],
    [1920, 1080],
    [2560, 1080],
  ]) {
    const view = layout(w, h)
    const target = project(star, 0, view)
    lens.set(w, h, 24, 1)
    assert.ok(lens.face(0, 10, 0))
    assert.ok(Math.hypot(lens.x - target.x, lens.y - target.y) < 0.01)
    assert.ok(lens.face(0, 0, 0))
    assert.ok(Math.abs(lens.y - (view.floor - 51 * view.unit)) < 0.01)
  }
})

// Capture the production interleaved buffer just before its GPU upload.
// Render time is supplied by the caller, just as it would be by the audio player.
function capture(width, height, budget) {
  const seq = new Sequence({ getContext: () => null }, true)
  const s = seq.points
  Object.assign(s, { width, height, budget, gl: budget > 0.2 ? {} : null, present() {} })
  return function frame(t, phase = 'playing', turn = 0, tap) {
    const scene = seq.draw(t, t, phase, turn, 0, tap)
    assert.ok(Object.values(scene).every(Number.isFinite))
    assert.ok(scene.alpha >= 0 && scene.alpha <= 1)
    const horizon = width / height <= 0.9 ? 0.761 : 0.791
    assert.ok(horizon * (scene.scale - 1) > scene.lift, 'Top of lake is visible at ' + t)
    const data = s.data.subarray(0, s.count * 7)
    assert.ok(data.length > 0 && data.length < s.data.length)
    assert.ok(data.every(Number.isFinite))
    return { digits: createHash('sha256').update(data).digest('hex'), count: s.count }
  }
}

test('All cuts have finite particles and seeking back to any beat gives an identical frame', () => {
  for (const mode of [
    [1280, 720, 1],
    [390, 844, 0.61],
    [844, 390, 0.19],
  ]) {
    const sample = capture(...mode)
    const burst = sample(12.92)
    assert.ok(burst.count > 34000 * mode[2])
    for (const t of [
      0, 0.74, 1.91, 3.27, 4.81, 5.7, 6.55, 7.6, 8.34, 9.05, 10.25, 11.7, 15.8, 16.5, 18.6, 20.35, 21.82,
      23.81,
    ])
      sample(t)
    assert.deepEqual(sample(12.92), burst)
  }
})

test('Galaxy rotation and two touch constellations independently change the projected scene', () => {
  const sample = capture(390, 844, 0.61)
  const disk = sample(17.36, 'free')
  assert.notEqual(sample(17.36, 'free', 0.85).digits, disk.digits)
  const ice = sample(17.36, 'free', 0, { id: 0, age: 0.66 })
  const star = sample(17.36, 'free', 0, { id: 1, age: 0.66 })
  const touched = sample(17.36, 'free', 0, { id: 0, age: 0.66, x: 0.81, y: 0.32 })
  assert.notEqual(touched.digits, ice.digits)
  assert.deepEqual(sample(17.36, 'free', 0, { id: 0, age: 2.9 }), disk)
  assert.ok(ice.count > disk.count && star.count > disk.count)
  assert.notEqual(ice.digits, star.digits)
})
