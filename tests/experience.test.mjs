import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { test } from 'node:test'
import { growTree, layout, project, TAU } from '../src/scene/model.ts'
import { atPoint, itemOf, pickTargets, STAR } from '../src/scene/pick.ts'
import { Spin } from '../src/scene/motion.ts'
import { keepsakes, restore } from '../src/keepsakes.ts'

const tree = growTree()
const views = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [579, 889],
  [768, 1024],
  [844, 390],
  [1024, 768],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
]
test('Every keepsake has one hanging location, a gift under the tree, and real artwork', () => {
  const all = keepsakes.map((_, i) => i)
  const items = tree.pendants.filter((p) => p.gift !== undefined)
  for (const floor of [true, false]) {
    assert.deepEqual(
      items
        .filter((p) => !!p.grounded === floor)
        .map((p) => p.gift)
        .sort((a, b) => a - b),
      all,
    )
  }
  for (const i of all) assert.ok(statSync('public/keepsakes/' + i + '.webp').size > 5000)
  const cards = keepsakes.map((k) => k.card).filter(Boolean)
  assert.equal(cards.length, 6)
  assert.equal(new Set(cards.map((c) => c.picture)).size, cards.length)
  for (const card of cards) {
    assert.ok(statSync('public/postcards/' + card.picture + '.webp').size > 20000)
    assert.equal(card.message.length, 3)
    assert.ok(card.message.every((line) => line.length < 24))
  }
})

test('The crown is repeatable, with no invalid positions or sudden gaps in the two strands', () => {
  assert.deepEqual(tree, growTree())
  for (const p of [...tree.sparks, ...tree.pendants, ...tree.boughs.flatMap((b) => [b.root, b.tip])]) {
    assert.ok(Number.isFinite(p.x + p.y + p.z))
  }
  assert.equal(tree.strings.length, 2)
  for (const line of tree.strings)
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1],
        q = line[i]
      assert.ok(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 18)
    }
})

test('In a full revolution all 12 tree gifts are reachable and no foreground present steals a tap', () => {
  for (const [w, h] of views) {
    const l = layout(w, h)
    const reached = new Set()
    for (let i = 0; i < 120; i++) {
      const scene = pickTargets(tree.pendants, (TAU * i) / 120, l)
      for (const target of scene.targets) {
        const { x, y, p } = target
        assert.ok(x > 0 && x < w && y > 0 && y < h)
        if (p.grounded) continue
        if (p.shape === 'topper') {
          assert.equal(itemOf(atPoint(x, y, l, scene, false)), STAR)
          continue
        }
        if (target.face < 0.16) continue
        for (const touch of [true, false]) {
          const selected = atPoint(x, y, l, scene, touch)
          assert.equal(
            selected?.p.gift,
            p.gift,
            'Incorrect target for ' + p.gift + ' at ' + w + '×' + h + ' and ' + i * 3 + ' degrees',
          )
        }
        reached.add(p.gift)
      }
      assert.equal(atPoint(0, 0, l, scene, true), undefined)
    }
    assert.equal(reached.size, keepsakes.length)
  }
})

test('A transparent area in front of a gift does not intercept a hit', () => {
  const l = layout(1280, 720)
  const screen = pickTargets(tree.pendants, 0, l)
  const rear = screen.targets.find((t) => t.p.grounded && t.p.gift === 0)
  const hit = atPoint(rear.x, rear.y, l, screen, false, (t) => t.p === rear.p)
  assert.equal(hit?.p, rear.p)
})

test('Collection navigation takes the short path and centers each chosen gift', () => {
  const l = layout(390, 844)
  const spin = new Spin()
  for (const p of tree.pendants.filter((p) => p.gift !== undefined && !p.grounded)) {
    spin.angle += 17
    spin.auto = true
    spin.goTo(p.yaw)
    assert.equal(spin.auto, false)
    assert.ok(Math.abs(spin.angle - spin.destination) <= Math.PI + 0.0001)
    for (let i = 0; i < 120; i++) spin.step(1 / 60, false)
    const t = project(p, spin.angle, l)
    assert.ok(Math.abs(t.x - l.center) < 0.05 && t.face > 0.999)
    assert.equal(spin.destination, null)
  }
})

test('Rotation inertia is independent of frame rate and reduced motion bypasses inertia', () => {
  const turn = (hz, reduced = false) => {
    const spin = new Spin()
    spin.start(10, 0)
    spin.move(135, 120, 420)
    spin.release(132)
    const angle = spin.angle
    for (let i = 0; i < hz; i++) spin.step(1 / hz, reduced)
    return spin.angle - angle
  }
  assert.ok(turn(60) > 0.2)
  assert.ok(Math.abs(turn(30) - turn(120)) < 0.000001)
  assert.equal(turn(60, true), 0)
})

test('Progress survives clean reloads and filters corrupt or outdated entries', () => {
  assert.deepEqual([...restore(null)], [])
  assert.deepEqual([...restore('broken')], [])
  assert.deepEqual([...restore('{}')], [])
  assert.deepEqual([...restore('[1,8,8,23,-8,"2",null,0.5,0]')], [1, 8, 0])
})
