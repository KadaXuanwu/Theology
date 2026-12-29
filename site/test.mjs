// Checks the parts that are easy to get quietly wrong: frontmatter, slugs,
// wikilink resolution, and whether the graph layout actually settles.
//
//   node site/test.mjs        (expects `node site/build.mjs` to have run)

import { execFileSync } from "node:child_process"
import { readFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import { buildPrompt, resolveLinks } from "../worker/context.js"
import { readRequest } from "../worker/index.js"
import { pack, unpack } from "../worker/pack.js"
import { rank, wordKey, words } from "../worker/search.js"
import { asksForSources } from "../worker/sources.js"
import { stem } from "../worker/stem.js"
import { splitAtOpenLink, watchForOpen } from "../worker/stream.js"
import { openIndex } from "../worker/vault.js"
import { BROKEN, DECLINED, NO_ANSWER, TOO_BUSY, TOO_SLOW, noAnswer } from "../worker/providers.js"
import { loadHistory, render, saveHistory } from "./assets/chat.js"
import { keepScroll, showCurrent } from "./assets/tree.js"
import { SECTIONS, parseFrontmatter, slugify } from "./lib/content.mjs"
import { createRenderer, htmlToText } from "./lib/markdown.mjs"
import {
  FAR,
  FIT,
  RING_EXTENT,
  fitCamera,
  labelExtent,
  neighbourhood,
  ringDash,
  seededRandom,
  stepForces,
  wrapLabel,
} from "./assets/graph.js"

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")

// The graph data carries a content hash in its name, so find it rather than
// hard coding a filename that changes with the content.
const readGraphData = async () => {
  const dir = resolve(repoRoot, "dist")
  const { readdir } = await import("node:fs/promises")
  const name = (await readdir(dir)).find((f) => /^graph.[a-f0-9]+.json$/.test(f))
  if (!name) throw new Error("no hashed graph.json in dist, run the build first")
  return JSON.parse(await readFile(resolve(dir, name), "utf8"))
}

// The layout a page shows first: every node on a seeded ring, then the forces
// run until they are quiet.
const ringStart = (data) => {
  const rand = seededRandom("global")
  const nodes = data.nodes.map((n, i) => {
    const angle = (i / data.nodes.length) * Math.PI * 2
    const spread = 60 + rand() * 90
    return {
      ...n,
      x: Math.cos(angle) * spread + (rand() - 0.5) * 24,
      y: Math.sin(angle) * spread + (rand() - 0.5) * 24,
      vx: 0,
      vy: 0,
      pinned: false,
    }
  })
  const index = new Map(nodes.map((n) => [n.id, n]))
  return { nodes, links: data.links.map((l) => ({ source: index.get(l.source), target: index.get(l.target) })) }
}
const settle = (g) => {
  let a = 1
  let steps = 0
  while (a > 0.004 && steps < 600) {
    a = stepForces(g.nodes, g.links, a, 0)
    steps++
  }
  return steps
}

// `node site/test.mjs --time-settle` prints the milliseconds that takes and
// stops. The wall clock check further down calls it, so the layout is timed in
// a process that has run nothing else, as on a page load. Timed in the middle
// of this file it took over twice as long once the graph passed 400 notes, at
// the same number of steps. It prints the fastest of five runs, since a single
// run swings by a factor of two with whatever else the machine is doing.
if (process.argv[2] === "--time-settle") {
  const data = await readGraphData()
  let fastest = Infinity
  for (let run = 0; run < 5; run++) {
    const g = ringStart(data)
    const started = performance.now()
    settle(g)
    fastest = Math.min(fastest, performance.now() - started)
  }
  console.log(Math.round(fastest))
  process.exit(0)
}

// The client is a handful of modules that app.js pulls together, so a check on
// what a page does reads the module that owns the behaviour. `wholeClient` is
// for the few rules that are only true across several of them at once. A
// Windows checkout hands the modules back with CRLF, so they are read as LF.
const clientDir = resolve(repoRoot, "site/assets")
const client = async (name) => (await readFile(resolve(clientDir, name), "utf8")).replace(/\r\n/g, "\n")
const wholeClient = async () => {
  const { readdir } = await import("node:fs/promises")
  const names = (await readdir(clientDir)).filter((f) => f.endsWith(".js"))
  return (await Promise.all(names.map(client))).join("\n\n")
}

let failures = 0
const check = (name, condition, detail = "") => {
  if (condition) {
    console.log(`  ok   ${name}`)
  } else {
    failures++
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`)
  }
}

console.log("frontmatter")
{
  const inline = parseFrontmatter("---\ntype: claim\ntags: [a, b]\n---\nBody here", "t")
  check("inline list", inline.data.tags.join(",") === "a,b")
  check("scalar", inline.data.type === "claim")
  check("body split", inline.body === "Body here")

  const block = parseFrontmatter("---\ntags:\n  - one\n  - two\nstatus: stub\n---\nX", "t")
  check("block list", block.data.tags.join(",") === "one,two")
  check("key after block list", block.data.status === "stub")

  const none = parseFrontmatter("# Just markdown", "t")
  check("no frontmatter", Object.keys(none.data).length === 0 && none.body === "# Just markdown")

  const empty = parseFrontmatter("---\ntags: []\n---\nY", "t")
  check("empty inline list", Array.isArray(empty.data.tags) && empty.data.tags.length === 0)
}

console.log("slugs")
{
  check("apostrophes dropped", slugify("Coerced Love Isn't Love") === "coerced-love-isnt-love")
  check("ampersand spelled out", slugify("Peoples, Duda & Marlowe 2016") === "peoples-duda-and-marlowe-2016")
  check("accents folded", slugify("Café Naïve") === "cafe-naive")
  check("no leading or trailing dashes", slugify("  -- Hello --  ") === "hello")
}

console.log("wikilinks")
{
  const known = { "Jesus Existed": { title: "Jesus Existed", url: "claims/jesus-existed" } }
  const r = createRenderer({ resolve: (t) => known[t] ?? null, rootPrefix: "../../" })
  const html = r.render(
    "# One\nA [[Jesus Existed]], an alias [[Jesus Existed|him]], a miss [[Nope]] and [[Jesus Existed#Evidence]].",
  )
  check("resolved link", html.includes('href="../../claims/jesus-existed/"'))
  check("alias text", html.includes(">him</a>"))
  check("anchor kept", html.includes('href="../../claims/jesus-existed/#evidence"'))
  check("broken flagged", html.includes("is-broken") && r.state.broken[0] === "Nope")
  check("outgoing collected once", [...r.state.links].length === 1)
  check("heading id", r.state.headings[0].id === "one")
  check("text extraction", htmlToText("<p>a <em>b</em></p>") === "a b")

  const dupes = createRenderer({ resolve: () => null, rootPrefix: "" })
  dupes.render("# Limits\n\n# Limits\n")
  check("duplicate heading ids differ", dupes.state.headings.map((h) => h.id).join(",") === "limits,limits-2")
}

console.log("graph layout")
{
  const data = await readGraphData()
  check("graph has nodes", data.nodes.length > 0, `${data.nodes.length}`)
  check("graph has links", data.links.length > 0, `${data.links.length}`)

  const ids = new Set(data.nodes.map((n) => n.id))
  check(
    "every link endpoint exists",
    data.links.every((l) => ids.has(l.source) && ids.has(l.target)),
  )
  check(
    "no self links",
    data.links.every((l) => l.source !== l.target),
  )

  const rand = seededRandom("global")
  const nodes = data.nodes.map((n, i) => {
    const angle = (i / data.nodes.length) * Math.PI * 2
    const spread = 60 + rand() * 90
    return { ...n, x: Math.cos(angle) * spread, y: Math.sin(angle) * spread, vx: 0, vy: 0, pinned: false }
  })
  const index = new Map(nodes.map((n) => [n.id, n]))
  const links = data.links.map((l) => ({ source: index.get(l.source), target: index.get(l.target) }))

  let alpha = 1
  let steps = 0
  while (alpha > 0.004 && steps < 5000) {
    alpha = stepForces(nodes, links, alpha)
    steps++
  }

  check("settles in reasonable time", steps < 400, `${steps} steps`)
  check(
    "no NaN positions",
    nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y)),
  )

  let minGap = Infinity
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      minGap = Math.min(minGap, Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y))
    }
  }
  check("nodes do not collapse together", minGap > 12, `closest pair ${minGap.toFixed(1)}`)

  // Repulsion spreads a layout as the square root of the node count, so the
  // bound has to scale the same way. A fixed number silently gets stricter
  // every time the vault grows, and fails on a layout that is fine.
  const span = Math.max(...nodes.map((n) => Math.hypot(n.x, n.y)))
  const bound = 520 * Math.sqrt(nodes.length)
  check("layout stays bounded", span < bound, `furthest node at ${span.toFixed(0)}, bound ${bound.toFixed(0)}`)

  const linkedAvg = links.reduce((s, l) => s + Math.hypot(l.source.x - l.target.x, l.source.y - l.target.y), 0) / links.length
  let allSum = 0
  let allCount = 0
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      allSum += Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y)
      allCount++
    }
  }
  const allAvg = allSum / allCount
  check(
    "linked nodes sit closer than average",
    linkedAvg < allAvg,
    `linked ${linkedAvg.toFixed(0)} vs all ${allAvg.toFixed(0)}`,
  )
}

console.log("dragging keeps the layout live")
{
  // A held node must keep pulling its neighbours for as long as it is held.
  // Without an alpha target the simulation cools after a few seconds and the
  // rest of the graph freezes mid drag.
  const a = { id: "a", x: 0, y: 0, vx: 0, vy: 0, pinned: true }
  const b = { id: "b", x: 40, y: 0, vx: 0, vy: 0, pinned: false }
  const links = [{ source: a, target: b }]
  const nodes = [a, b]

  let alpha = 1
  for (let i = 0; i < 600; i++) alpha = stepForces(nodes, links, alpha, 0)
  check("alpha reaches zero with no target", alpha < 0.004, alpha.toExponential(2))

  let held = 1
  for (let i = 0; i < 600; i++) held = stepForces(nodes, links, held, 0.3)
  check("alpha holds at the target while dragging", Math.abs(held - 0.3) < 0.01, held.toFixed(4))

  // drag the pinned node far away; the free one should follow it
  a.x = 600
  a.y = 0
  const startGap = Math.abs(b.x - a.x)
  let live = 0.3
  for (let i = 0; i < 400; i++) live = stepForces(nodes, links, live, 0.3)
  const endGap = Math.abs(b.x - a.x)
  check("a held node still drags its neighbour along", endGap < startGap, `gap ${startGap.toFixed(0)} -> ${endGap.toFixed(0)}`)
  check("the held node itself never drifts", a.x === 600 && a.y === 0)
}

console.log("a released node comes back to the middle")
{
  // Dragging a node far out and letting go must not leave it parked there.
  // Plain alpha decay gives a fixed movement budget, so a long drag ends with
  // the layout stretched and off centre. Holding a floor until it stops moving
  // is what brings it home.
  const data = await readGraphData()
  const build = () => {
    const rand = seededRandom("global")
    const nodes = data.nodes.map((n, i) => {
      const angle = (i / data.nodes.length) * Math.PI * 2
      const spread = 60 + rand() * 90
      return {
        ...n,
        x: Math.cos(angle) * spread + (rand() - 0.5) * 24,
        y: Math.sin(angle) * spread + (rand() - 0.5) * 24,
        vx: 0,
        vy: 0,
        pinned: false,
      }
    })
    const index = new Map(nodes.map((n) => [n.id, n]))
    return { nodes, links: data.links.map((l) => ({ source: index.get(l.source), target: index.get(l.target) })) }
  }
  const radius = (ns) => Math.max(...ns.map((n) => Math.hypot(n.x, n.y)))
  const centroid = (ns) => Math.hypot(
    ns.reduce((s, n) => s + n.x, 0) / ns.length,
    ns.reduce((s, n) => s + n.y, 0) / ns.length,
  )
  const fastest = (ns, a) => Math.max(...ns.map((n) => Math.hypot(n.vx, n.vy) * a))

  const g = build()
  let a = 1
  while (a > 0.004) a = stepForces(g.nodes, g.links, a, 0)
  const baseRadius = radius(g.nodes)

  // hold one node far outside the layout, long enough for the rest to follow
  // Held four layout radii out, in a fixed direction. A fixed coordinate stops
  // being outside the layout once the vault is big enough, and then the test
  // passes without ever having dragged anything.
  const victim = g.nodes[0]
  victim.pinned = true
  const far = baseRadius * 4
  let held = 0.3
  for (let t = 0; t < 300; t++) {
    victim.x = far * 0.858
    victim.y = far * 0.515
    held = stepForces(g.nodes, g.links, held, 0.3)
  }
  check("the drag really did pull the layout out of shape", radius(g.nodes) > baseRadius * 3)

  // release, exactly as the code does
  victim.pinned = false
  let r = Math.max(held, 0.3)
  let ticks = 0
  while (ticks < 10000) {
    r = stepForces(g.nodes, g.links, r, 0.12)
    ticks++
    if (ticks > 30 && fastest(g.nodes, r) < 0.15) break
  }

  check("it comes to rest rather than running forever", ticks < 10000,`${ticks} ticks`)
  check(
    "the layout is compact again",
    radius(g.nodes) < baseRadius * 1.35,
    `${radius(g.nodes).toFixed(0)} vs base ${baseRadius.toFixed(0)}`,
  )
  check("and centred again", centroid(g.nodes) < 40, `centroid ${centroid(g.nodes).toFixed(0)} from origin`)
  check(
    "the dragged node is back inside the layout",
    Math.hypot(victim.x, victim.y) < baseRadius,
    `at ${Math.hypot(victim.x, victim.y).toFixed(0)}, layout radius ${baseRadius.toFixed(0)}`,
  )
}

console.log("the layout is settled before it is shown")
{
  const data = await readGraphData()
  const build = () => ringStart(data)

  const first = build()
  const steps = settle(first)
  check("settles within the step budget", steps < 600, `${steps} steps`)
  const took = Number(
    execFileSync(process.execPath, [fileURLToPath(import.meta.url), "--time-settle"], { encoding: "utf8" }),
  )
  // Each step weighs every pair of nodes against each other, so the time grows
  // with the square of the notes: a fixed bound in ms fails as the vault grows
  // (120, 250 and then 400 ms were each outgrown). The bound is per pair per
  // step. On 2026-12-11 a desktop gave 8 to 10 ns from 200 to 556 notes, and
  // GitHub's runners stay under 9 ns, since they passed 400 ms at 556 notes.
  // 25 ns leaves room for a busy machine, where the fastest of five runs still
  // swings by a factor of two. A step that got slower per pair fails it.
  const pairSteps = steps * ((data.nodes.length * (data.nodes.length - 1)) / 2)
  const nsPerPair = (took * 1e6) / pairSteps
  check(
    "cheap enough to do before painting",
    nsPerPair < 25,
    `${took}ms for ${data.nodes.length} notes, ${nsPerPair.toFixed(1)} ns per pair per step`,
  )

  const second = build()
  settle(second)
  const same = first.nodes.every(
    (n, i) => Math.abs(n.x - second.nodes[i].x) < 1e-9 && Math.abs(n.y - second.nodes[i].y) < 1e-9,
  )
  check("same layout every time, so the graph does not jump between loads", same)

  // A settled force layout is not the ring it starts from: the distance of each
  // node from the centre should vary a lot more than it did at the start.
  const spreadOf = (nodes) => {
    const cx = nodes.reduce((s, n) => s + n.x, 0) / nodes.length
    const cy = nodes.reduce((s, n) => s + n.y, 0) / nodes.length
    const radii = nodes.map((n) => Math.hypot(n.x - cx, n.y - cy))
    const mean = radii.reduce((s, r) => s + r, 0) / radii.length
    return Math.sqrt(radii.reduce((s, r) => s + (r - mean) ** 2, 0) / radii.length) / mean
  }
  const ringSpread = spreadOf(build().nodes)
  const settledSpread = spreadOf(first.nodes)
  check(
    "settled layout differs from the ring it starts as",
    settledSpread > ringSpread,
    `ring ${ringSpread.toFixed(3)} -> settled ${settledSpread.toFixed(3)}`,
  )
}

console.log("a big overview settles on the tree before the first paint")
{
  const data = await readGraphData()
  // What presettle() in graph.js runs above FAR.minNodes: 200 steps at most.
  const settleFar = (g) => {
    let a = 1
    for (let steps = 0; a > 0.004 && steps < 200; steps++) a = stepForces(g.nodes, g.links, a, 0, true)
    return g
  }
  const settleExact = (g) => {
    let a = 1
    for (let steps = 0; a > 0.004 && steps < 200; steps++) a = stepForces(g.nodes, g.links, a, 0)
    return g
  }
  check("the vault is big enough to use the tree", data.nodes.length > FAR.minNodes, `${data.nodes.length} notes`)
  const first = settleFar(ringStart(data))
  const second = settleFar(ringStart(data))
  check(
    "same layout every time on the tree too",
    first.nodes.every((n, i) => n.x === second.nodes[i].x && n.y === second.nodes[i].y),
  )
  // The layout is chaotic, so node by node the tree's layout lands elsewhere,
  // as it would after any change to a start position. What a reader sees is
  // its size and how long its links are, so those stay within 10 percent of
  // the exact sum's. On 2026-12-11 both were within 5 percent, here and at twice the notes.
  const exact = settleExact(ringStart(data))
  const radius = (g) => Math.sqrt(g.nodes.reduce((s, n) => s + n.x * n.x + n.y * n.y, 0) / g.nodes.length)
  const linkLength = (g) =>
    g.links.reduce((s, l) => s + Math.hypot(l.source.x - l.target.x, l.source.y - l.target.y), 0) / g.links.length
  const near = (a, b) => Math.abs(a / b - 1) < 0.1
  check(
    "as wide as the exact layout",
    near(radius(first), radius(exact)),
    `${radius(first).toFixed(0)} vs ${radius(exact).toFixed(0)}`,
  )
  check(
    "with links as long",
    near(linkLength(first), linkLength(exact)),
    `${linkLength(first).toFixed(1)} vs ${linkLength(exact).toFixed(1)}`,
  )
}

// The wait before the overview paints, timed in a real browser: the page as
// served, with every category shown and the Sourced switch off, which is the
// biggest the overview gets. Then again with every note and link copied once,
// for a vault twice the size. presettle() in graph.js marks its own time.
//
// The bound holds both. On 2026-12-11 headless Edge on a desktop took about
// 160 ms at 556 notes and 370 ms at 1112 on the tree, and 265 and 1030 ms on
// the exact sum, so 750 ms fails the exact sum at twice the notes and leaves
// room for a slower machine. Each figure is the fastest of three loads.
// It needs Chrome or Edge on the machine (GitHub's Ubuntu runner has Chrome);
// without either it says so and skips rather than stopping the deploy.
console.log("the overview paints without a long wait")
{
  const PAINT_BUDGET = 750
  const { chromium } = await import("playwright-core")
  let browser = null
  for (const channel of ["chrome", "msedge"]) {
    try {
      browser = await chromium.launch({ channel, headless: true })
      break
    } catch {
      /* try the next browser */
    }
  }
  if (!browser) {
    console.log("  skip no Chrome or Edge found, so the overview was not timed")
  } else {
    const dist = resolve(repoRoot, "dist")
    const { readdir } = await import("node:fs/promises")
    const graphName = (await readdir(dist)).find((f) => /^graph.[a-f0-9]+.json$/.test(f))
    const data = JSON.parse(await readFile(resolve(dist, graphName), "utf8"))
    const doubled = {
      nodes: [...data.nodes, ...data.nodes.map((n) => ({ ...n, id: `${n.id} (copy)` }))],
      links: [
        ...data.links,
        ...data.links.map((l) => ({ source: `${l.source} (copy)`, target: `${l.target} (copy)` })),
      ],
    }
    const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" }
    const timeOverview = async (graph) => {
      let fastest = null
      for (let load = 0; load < 3; load++) {
        const page = await browser.newPage()
        await page.addInitScript(() => {
          localStorage.setItem("hiddenGraphKinds.2", "[]")
          localStorage.setItem("sourcedOnly", "0")
        })
        // The page is served from dist by the browser itself, so no port is
        // needed. The base path does not matter: every link is relative.
        await page.route("http://site.test/**", async (route) => {
          let path = decodeURIComponent(new URL(route.request().url()).pathname)
          if (path.endsWith("/")) path += "index.html"
          if (/\/graph\.[a-f0-9]+\.json$/.test(path)) {
            return route.fulfill({ body: JSON.stringify(graph), contentType: "application/json" })
          }
          try {
            const body = await readFile(resolve(dist, `.${path}`))
            const type = types[path.slice(path.lastIndexOf("."))] ?? "application/octet-stream"
            await route.fulfill({ body, contentType: type })
          } catch {
            await route.fulfill({ status: 404, body: "" })
          }
        })
        await page.goto("http://site.test/graph/")
        await page.waitForFunction(() => performance.getEntriesByName("graph-presettle").length > 0, null, {
          timeout: 60000,
        })
        const [entry] = await page.evaluate(() =>
          performance.getEntriesByName("graph-presettle").map((e) => ({ ms: e.duration, ...e.detail })),
        )
        await page.close()
        if (!fastest || entry.ms < fastest.ms) fastest = entry
      }
      return fastest
    }
    for (const [label, graph] of [
      ["as it is", data],
      ["at twice the notes", doubled],
    ]) {
      const timed = await timeOverview(graph)
      check(
        `${label}, it timed every note on the map`,
        timed.nodes === graph.nodes.length && timed.steps === 200,
        `${timed.nodes} of ${graph.nodes.length} notes, ${timed.steps} steps`,
      )
      check(
        `${label}, it settles within ${PAINT_BUDGET} ms`,
        timed.ms < PAINT_BUDGET,
        `${Math.round(timed.ms)} ms for ${timed.nodes} notes`,
      )
    }
    await browser.close()
  }
}

console.log("the graph is never left invisible")
{
  // The canvas must not need an animation to become visible. Anywhere the
  // animation does not progress, an opacity keyframe leaves a blank graph.
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const canvasRule = sheet.match(/\.graph-mount canvas \{[^}]*}/s)?.[0] ?? ""
  check("found the canvas rule", canvasRule.length > 0)
  check(
    "it does not depend on an animation to be visible",
    !/animation|opacity/.test(canvasRule),
    canvasRule.replace(/\s+/g, " ").slice(0, 100),
  )
}

console.log("reheating never yanks the camera")
{
  // The loop auto-fits the view while alpha is above 0.35, which is meant for
  // the first settle only. A reheat above that would re-fit mid gesture and
  // drag the camera out from under the reader.
  const source = await readFile(resolve(repoRoot, "site/assets/graph.js"), "utf8")
  const threshold = Number(source.match(/alpha > ([\d.]+)\) fit\(\)/)?.[1])
  const reheats = [...source.matchAll(/reheat\(([\d.]+)\)/g)].map((m) => Number(m[1]))
  check("found the auto-fit threshold", Number.isFinite(threshold), String(threshold))
  check("found the reheat calls", reheats.length > 0, reheats.join(", "))
  check(
    "every reheat stays below it",
    reheats.every((v) => v < threshold),
    `${reheats.join(", ")} vs ${threshold}`,
  )
}

console.log("the enlarged graph separates neighbours from context")
{
  const data = await readGraphData()
  const focus = data.nodes.find((n) => n.degree > 3).id

  const direct = new Set([focus])
  for (const l of data.links) {
    if (l.source === focus) direct.add(l.target)
    if (l.target === focus) direct.add(l.source)
  }

  const sub = neighbourhood(data, focus, 2)
  const hopOf = new Map(sub.nodes.map((n) => [n.id, n.hop]))

  check("the focus is hop zero", hopOf.get(focus) === 0)
  check(
    "everything it links to is hop one",
    [...direct].filter((id) => id !== focus).every((id) => hopOf.get(id) === 1),
  )
  check(
    "everything else it pulls in is further out",
    sub.nodes.filter((n) => !direct.has(n.id)).every((n) => n.hop === 2),
  )
  check("there is something to dim", sub.nodes.some((n) => n.hop === 2), `${sub.nodes.length} nodes`)

  // depth 1 must stay exactly what the sidebar shows, all of it undimmed
  const rail = neighbourhood(data, focus, 1)
  check("the sidebar view has nothing past the first hop", rail.nodes.every((n) => n.hop <= 1))
  check("and matches the direct neighbours exactly", rail.nodes.length === direct.size, `${rail.nodes.length} vs ${direct.size}`)

  // several graphs share one data object, so hop counts must not leak
  const other = data.nodes.find((n) => n.id !== focus && !direct.has(n.id))?.id
  if (other) {
    const second = neighbourhood(data, other, 2)
    check(
      "focusing elsewhere does not inherit the previous hop counts",
      second.nodes.find((n) => n.id === other)?.hop === 0,
    )
    check(
      "and the shared data is left untouched",
      data.nodes.every((n) => n.hop === undefined),
    )
  }

  // the drawing has to actually act on the hop
  const source = await readFile(resolve(repoRoot, "site/assets/graph.js"), "utf8")
  const fades = source.match(/const HOP_FADE = {([^}]*)}/)?.[1] ?? ""
  const amount = (part) => Number(fades.match(new RegExp(part + ": ([0-9.]+)"))?.[1])
  check("the circle, its label and its links fade by their own amounts", ["node", "label", "link"].every((p) => amount(p) > 0 && amount(p) < 1), fades.trim())
  check("the circle recedes furthest", amount("node") < amount("link") && amount("node") < amount("label"), `node ${amount("node")}, link ${amount("link")}, label ${amount("label")}`)
  check("the label stays the most readable of the three", amount("label") > amount("link"), `label ${amount("label")} vs link ${amount("link")}`)
  check("and the drawing actually uses them", ["fade(node, \"node\")","fade(node, \"label\")","fade(link.source, \"link\")"].every((needle) => source.includes(needle)))
}

console.log("node labels wrap to two short rows")
{
  // A rough stand-in for canvas text metrics at the size labels are drawn.
  const measure = (t) => t.length * 5.6
  const maxWidth = 92
  const wrap = (t) => wrapLabel(measure, t, maxWidth, 2)

  const data = await readGraphData()
  const titles = data.nodes.map((n) => n.id)

  check(
    "no label runs past the width limit",
    titles.every((t) => wrap(t).every((line) => measure(line) <= maxWidth)),
    titles.find((t) => wrap(t).some((line) => measure(line) > maxWidth)) ?? "",
  )
  check(
    "and none runs to a third row",
    titles.every((t) => wrap(t).length <= 2),
    titles.find((t) => wrap(t).length > 2) ?? "",
  )
  check(
    "long titles actually use the second row",
    titles.filter((t) => wrap(t).length === 2).length > 0,
    `${titles.filter((t) => wrap(t).length === 2).length} of ${titles.length} wrap`,
  )
  check(
    "short titles stay on one row",
    wrap("Jesus Existed").length === 1,
    JSON.stringify(wrap("Jesus Existed")),
  )

  // It splits on spaces. A regex that lost its backslash would split on the
  // letter s instead, quietly shredding every title that contains one.
  check("it breaks on words, not on letters", wrap("Jesus Existed")[0] === "Jesus Existed")
  check(
    "a title too long for two rows is trimmed, not dropped",
    wrap("God Punishes Humans for a Flaw He Built into Them").at(-1).endsWith("…"),
  )
  check("a single unbreakable word is trimmed too", wrap("Supercalifragilisticexpialidocious").length === 1)
  check("empty text yields nothing to draw", wrap("").length === 0)
  check(
    "punctuation and ampersands survive",
    wrap("Peoples, Duda & Marlowe 2016").join(" ").startsWith("Peoples, Duda &"),
    JSON.stringify(wrap("Peoples, Duda & Marlowe 2016")),
  )
}

console.log("labels clear the ring and hold their size")
{
  const source = await readFile(resolve(repoRoot, "site/assets/graph.js"), "utf8")

  // The focused and hovered nodes carry a ring outside the circle. If the label
  // offset ignores it, it sits hard against that ring.
  const num = (name, key) => Number(source.match(new RegExp(name + "[^}]*" + key + ":\\s*([0-9.]+)"))?.[1])
  const ringGap = num("const RING = \\{", "gap")
  const ringWidth = num("const RING = \\{", "width")
  const labelGap = num("const LABEL = \\{", "gap")

  check("the ring geometry is declared", Number.isFinite(ringGap) && Number.isFinite(ringWidth), `gap ${ringGap}, width ${ringWidth}`)
  check("the label gap is declared", Number.isFinite(labelGap), String(labelGap))

  const ringOuter = ringGap + ringWidth / 2
  check(
    "the label starts outside the ring, not on it",
    ringOuter + labelGap > ringOuter,
    `ring reaches r+${ringOuter}, label starts r+${ringOuter + labelGap}`,
  )
  check("and the drawing uses the ring extent, not the bare radius", source.includes("r + RING_EXTENT + LABEL.gap"))
  check("the ring is drawn at the same radius the label allows for", source.includes("arc(x, y, r + RING.gap"))

  // The note the graph was opened for is ringed, and so is whatever the pointer
  // is on. One solid, one dotted, or the reader cannot tell where they are from
  // what they are reaching for.
  const ringBlock = source.match(/if \(seeded\.has\(node\.id\) \|\| touched\) \{[\s\S]*?\n      \}/)?.[0] ?? ""
  check("hover and drag are the same state to the ring", source.includes("const touched = node === hovered || node === dragging"))
  check("the dots go on only for that state", /if \(touched\) \{[\s\S]*?setLineDash\(ringDash\(/.test(ringBlock), ringBlock.length > 0 ? "found" : "no ring block")
  check("and come off again, so the seeded ring stays solid", ringBlock.includes("ctx.setLineDash([])"))
  check("the round cap is put back too, or the links inherit it", ringBlock.includes('ctx.lineCap = "butt"'))

  // A dash length that does not divide the circumference leaves a long or a
  // short piece at the seam, and node radii differ, so every ring would show a
  // different join.
  for (const radius of [4, 7.5, 11, 26]) {
    const [ink, gap] = ringDash(radius)
    const steps = (2 * Math.PI * radius) / (ink + gap)
    check(
      `the dots close the ring at r=${radius}`,
      Math.abs(steps - Math.round(steps)) < 1e-9 && ink > 0 && gap > ink,
      `${steps.toFixed(6)} steps of ${ink.toFixed(2)} on, ${gap.toFixed(2)} off`,
    )
  }

  // Bolding on hover re-measures the text, so the label rewraps and reads as
  // though it grew. The weight stays fixed and hover shows through colour.
  const font = source.match(/const labelFont = .*/)?.[0] ?? ""
  check("the label font is declared in one place", font.length > 0, font)
  check("its weight does not change on hover", !/hovered/.test(font), font)
  check("and both the drawing and the fit read it from there", source.includes("ctx.font = labelFont(size)"))
  check("hover is still signalled, by colour", source.includes("node === hovered ? colors.text : colors.muted"))

  // Leaving the canvas has to drop the tooltip with the highlight.
  const leave = source.match(/function onPointerLeave\(\) \{[\s\S]*?\n  \}/)?.[0] ?? ""
  check("leaving the canvas clears the tooltip", /canvas\.title = ""/.test(leave), leave.replace(/\s+/g, " ").slice(0, 90))
}

console.log("the opening view leaves room for the labels")
{
  const data = await readGraphData()

  // A stand-in for canvas text metrics at the size labels are drawn.
  const measure = (t) => t.length * 5.6
  const room = (node, scale) => labelExtent(measure, node.id, Math.min(13, 10 + scale))

  // Same start positions and same settling the graph itself uses, so the
  // layouts being fitted are the ones a reader actually gets.
  const layout = (focus, depth) => {
    const subset = focus ? neighbourhood(data, focus, depth) : data
    const rand = seededRandom(Array.isArray(focus) ? focus.join("\u0000") : (focus ?? "global"))
    const nodes = subset.nodes.map((n, i) => {
      const angle = (i / subset.nodes.length) * Math.PI * 2
      const spread = 60 + rand() * 90
      return {
        ...n,
        x: Math.cos(angle) * spread + (rand() - 0.5) * 24,
        y: Math.sin(angle) * spread + (rand() - 0.5) * 24,
        vx: 0,
        vy: 0,
        r: 4 + Math.sqrt(n.degree || 0) * 2.1,
      }
    })
    const index = new Map(nodes.map((n) => [n.id, n]))
    const links = subset.links
      .map((l) => ({ source: index.get(l.source), target: index.get(l.target) }))
      .filter((l) => l.source && l.target)
    let a = 1
    for (let step = 0; step < 600 && a > 0.004; step++) a = stepForces(nodes, links, a, 0)
    return nodes
  }

  // Every pixel the graph draws for a node, in canvas coordinates. The ring
  // counts: a section's graph rings every note in the section, so a whole edge
  // of the layout can be carrying one.
  const drawn = (node, camera, width, height) => {
    const x = (node.x - camera.x) * camera.scale + width / 2
    const y = (node.y - camera.y) * camera.scale + height / 2
    const r = node.r * Math.max(camera.scale, 0.55) + RING_EXTENT
    const { half, drop } = room(node, camera.scale)
    return { left: x - Math.max(r, half), right: x + Math.max(r, half), top: y - r, bottom: y + Math.max(r, r + drop) }
  }

  // The rail runs from 11rem to 20rem tall and shows one hop.
  const rail = [
    ["the smallest rail", 236, 176],
    ["a taller rail", 268, 320],
  ]
  // Full pages, measured off the built site. A note's landscape box is 27px
  // shorter than a section's, which is the breadcrumb row a note carries and a
  // section does not.
  const notePage = [
    ["the enlarged view", 900, 560],
    ["a phone", 340, 420],
    ["a tall phone", 337, 561],
    ["a phone on its side", 626, 145],
  ]
  const sectionPage = [
    ["a desktop", 838, 515],
    ["a phone", 371, 553],
    ["a phone on its side", 626, 172],
  ]

  const claims = data.nodes.filter((n) => n.kind === "claim").map((n) => n.id)
  const against = data.nodes.filter((n) => n.kind === "argument-against").map((n) => n.id)
  // Focus, hops, canvases: each layout at the depth its page actually asks for,
  // on the boxes that page actually gives it. A section is the shape the tree
  // opens when a folder is picked: every note of one kind at once.
  const cases = [
    ["God Is Brutal and Not Merciful", 1, rail],
    ["Jesus Existed", 1, rail],
    [data.nodes[0].id, 1, rail],
    ["God Is Brutal and Not Merciful", 2, notePage],
    ["General Revelation Leaves People Without Excuse", 2, notePage],
    [data.nodes[0].id, 2, notePage],
    [claims, 2, sectionPage],
    [against, 2, sectionPage],
  ]
  const nameOf = (focus) => (Array.isArray(focus) ? `a section of ${focus.length}` : focus)

  let worstBottom = 0
  let clipped = []
  let clippedAtFloor = []
  for (const [focus, depth, canvases] of cases) {
    const nodes = layout(focus, depth)
    for (const [name, width, height] of canvases) {
      const camera = fitCamera(nodes, width, height, room)
      // Once the fit is at its smallest zoom it has nothing left to give.
      const floored = camera.scale <= FIT.min + 1e-9
      for (const node of nodes) {
        const box = drawn(node, camera, width, height)
        if (box.left < 0 || box.right > width || box.top < 0 || box.bottom > height) {
          ;(floored ? clippedAtFloor : clipped).push(
            `${nameOf(focus)} on ${name} (${nodes.length} nodes): ${node.id}`,
          )
        }
        worstBottom = Math.max(worstBottom, box.bottom / height)
      }
    }
  }

  check("nothing is cut off while the fit still has room to zoom out", clipped.length === 0, clipped[0] ?? "")
  // Two shapes run out of room. A busy note on a phone held sideways: around
  // twenty labelled nodes in 145px of height, already at the smallest zoom the
  // graph allows. And any layout past about forty nodes, which no zoom floor
  // fits legibly and which the People folder made ordinary. The floor is what
  // keeps the circles big enough to see at all, and the graph pans, so both are
  // the trade rather than a fit giving up.
  const excused = (c) => c.includes("on its side") || Number(c.match(/\((\d+) nodes\)/)[1]) > 40
  check(
    "and anything cut off had run out of zoom first",
    clippedAtFloor.every(excused),
    clippedAtFloor.find((c) => !excused(c)) ?? "",
  )
  check("and the lowest one still reaches the bottom of the canvas", worstBottom > 0.8, worstBottom.toFixed(3))

  // Without the label allowance the old fit really did cut text off, which is
  // what this is here to stop happening again.
  const nodes = layout("God Is Brutal and Not Merciful", 1)
  const blind = fitCamera(nodes, 236, 176, () => ({ half: 0, drop: 0 }))
  check(
    "ignoring labels would push them past the edge",
    nodes.some((n) => drawn(n, blind, 236, 176).bottom > 176),
  )

  // The label room is real screen pixels: two rows plus the ring it clears.
  const twoRows = labelExtent(measure, "The Covenant Changed with Christ", 12)
  const oneRow = labelExtent(measure, "Sin", 12)
  check("two rows reserve more than one", twoRows.drop > oneRow.drop, `${twoRows.drop.toFixed(1)} vs ${oneRow.drop.toFixed(1)}`)
  check("and a label never claims more than its wrap width", twoRows.half <= 92 / 2 + 0.01, twoRows.half.toFixed(1))
  check("the reserved drop clears the focus ring", oneRow.drop > 3 + 1.5 / 2 + 4)

  // A graph that only labels on hover should not reserve room it never uses.
  const spread = layout(null, 1)
  const withLabels = fitCamera(spread, 900, 560, room)
  const withoutLabels = fitCamera(spread, 900, 560)
  check("labels cost the view some room", withLabels.scale < withoutLabels.scale, `${withLabels.scale.toFixed(3)} vs ${withoutLabels.scale.toFixed(3)}`)

  // Same input, same camera, every time.
  const again = fitCamera(layout("Jesus Existed", 1), 268, 320, room)
  const once = fitCamera(layout("Jesus Existed", 1), 268, 320, room)
  check("the fit is deterministic", again.scale === once.scale && again.x === once.x && again.y === once.y)
  check("it never zooms past the cap", withoutLabels.scale <= 2.2 && withLabels.scale >= 0.25)
  // A graph that only labels once you zoom in should not reserve room for text
  // it never draws. Mirrors what the graph itself does: reserve from the first
  // pass that crosses the threshold, then keep reserving.
  const hoverRoom = () => {
    let on = false
    return (node, scale) => {
      on = on || scale > 1.15
      return on ? room(node, scale) : { half: 0, drop: 0 }
    }
  }
  const small = fitCamera(spread, 340, 420, hoverRoom())
  check(
    "a graph too far out to label costs nothing",
    small.scale === fitCamera(spread, 340, 420).scale && small.scale <= 1.15,
    small.scale.toFixed(3),
  )
  // Needs a note with few neighbours, so the fit zooms in past the label threshold.
  // Picked from the data rather than named: a named note gains neighbours as the
  // vault grows and stops qualifying (Anselm did when Nikk Effingham was sourced).
  const fewest = [...data.nodes].sort((a, b) => a.degree - b.degree || a.id.localeCompare(b.id))
  const closeId = fewest.find((n) => {
    const scale = fitCamera(layout(n.id, 1), 268, 235).scale
    return scale > 1.15 && scale < 2.2
  })?.id
  check("some note is small enough to zoom in past the label threshold", Boolean(closeId), closeId)
  const close = layout(closeId, 1)
  check(
    "one zoomed in far enough still makes room",
    fitCamera(close, 268, 235, hoverRoom()).scale < fitCamera(close, 268, 235).scale,
    `${fitCamera(close, 268, 235, hoverRoom()).scale.toFixed(3)} vs ${fitCamera(close, 268, 235).scale.toFixed(3)}`,
  )

  check("an empty graph has no camera", fitCamera([], 300, 300, room) === null)
  check("nor does one with no canvas yet", fitCamera(spread, 0, 0, room) === null)
}

console.log("local graph")
{
  const data = await readGraphData()
  const focus = data.nodes.find((n) => n.degree > 2).id
  const local = neighbourhood(data, focus, 1)

  check("focus included", local.nodes.some((n) => n.id === focus))
  const expected = new Set([focus])
  for (const l of data.links) {
    if (l.source === focus) expected.add(l.target)
    if (l.target === focus) expected.add(l.source)
  }
  check("exactly the neighbours", local.nodes.length === expected.size, `${local.nodes.length} vs ${expected.size}`)
  check(
    "links stay inside the subset",
    local.links.every((l) => expected.has(l.source) && expected.has(l.target)),
  )
  check("unknown focus is empty", neighbourhood(data, "No Such Note", 1).nodes.length === 0)
}

console.log("text and graph are two views of the same note")
{
  const { readdir } = await import("node:fs/promises")
  const dist = resolve(repoRoot, "dist")
  const read = (p) => readFile(resolve(dist, p), "utf8")

  const notePath = "claims/jesus-existed"
  const text = await read(`${notePath}/index.html`)
  const graph = await read(`${notePath}/graph/index.html`)

  const tabs = (html) =>
    [...html.matchAll(/<(a|span) class="view-tab([^"]*)"([^>]*)>(?:<svg[\s\S]*?<\/svg>)<span>([^<]+)<\/span>/g)].map((m) => ({
      label: m[4],
      active: m[2].includes("is-active"),
      href: m[3].match(/href="([^"]+)"/)?.[1] ?? null,
    }))

  const onText = tabs(text)
  const onGraph = tabs(graph)

  check("both views offer both tabs", onText.length === 2 && onGraph.length === 2, `${onText.length} / ${onGraph.length}`)
  check("text view marks Text active", onText.find((t) => t.label === "Text")?.active === true)
  check("graph view marks Graph active", onGraph.find((t) => t.label === "Graph")?.active === true)
  check(
    "the active tab is not a link, so it cannot navigate to itself",
    onText.find((t) => t.active)?.href === null && onGraph.find((t) => t.active)?.href === null,
  )
  check(
    "each links to the other view of the same note",
    onText.find((t) => t.label === "Graph")?.href?.endsWith(`${notePath}/graph/`) === true &&
      onGraph.find((t) => t.label === "Text")?.href?.endsWith(`${notePath}/`) === true,
  )

  check("the graph view focuses that note", graph.includes('data-focus="Jesus Existed"'))
  check("and reaches further than the sidebar graph does", graph.includes('data-depth="2"'))
  check("the note stays selected in the sidebar", graph.includes('aria-current="page" data-note="Jesus Existed"'))
  check("the graph view drops the prose", !graph.includes('class="note-body"'))

  // every note gets one
  const notes = JSON.parse(await readFile(resolve(dist, (await readdir(dist)).find((f) => /^search-index\./.test(f))), "utf8"))
  let missing = []
  for (const n of notes) {
    try {
      await readFile(resolve(dist, `${n.url}/graph/index.html`), "utf8")
    } catch {
      missing.push(n.url)
    }
  }
  check("every note has a graph view", missing.length === 0, missing.join(", "))
}

console.log("moving between notes keeps the view you are in")
{
  const dist = resolve(repoRoot, "dist")
  const read = (p) => readFile(resolve(dist, p), "utf8")
  // The backlinks list carries data-note too, so read only the explorer.
  const sidebarLinks = (html) => {
    const from = html.indexOf("<aside class=\"sidebar\" id=\"explorer\">")
    if (from < 0) return []
    const tree = html.slice(from, html.indexOf("</aside>", from))
    return [...tree.matchAll(/<li><a href="([^"]*)"[^>]*data-note=/g)].map((m) => m[1])
  }
  // strip the leading ../ hops and any trailing view segment
  const notePath = (href) => href.replace(/^(\.\.\/)+/, "").replace(/graph\/$/, "")

  const text = await read("claims/jesus-existed/index.html")
  const graph = await read("claims/jesus-existed/graph/index.html")

  const fromText = sidebarLinks(text)
  const fromGraph = sidebarLinks(graph)

  check(
    "both views list every note in the sidebar",
    fromText.length === fromGraph.length && fromText.length > 20,
    `${fromText.length} / ${fromGraph.length}`,
  )
  check("reading the text, the sidebar goes to text", fromText.every((h) => !h.endsWith("/graph/")), fromText[0])
  check("reading the graph, the sidebar goes to graph", fromGraph.every((h) => h.endsWith("/graph/")), fromGraph[0])
  check(
    "and both point at the same notes, in the same order",
    fromText.every((h, i) => notePath(h) === notePath(fromGraph[i])),
    fromText.findIndex((h, i) => notePath(h) !== notePath(fromGraph[i])).toString(),
  )

  // the note you are on stays marked in both
  check("the current note is marked while reading it", text.includes('aria-current="page" data-note="Jesus Existed"'))
  check("and while looking at its graph", graph.includes('aria-current="page" data-note="Jesus Existed"'))

  // clicking a node, and opening a search result, follow the same rule
  const app = await wholeClient()
  check("the view is read from the page, not guessed", app.includes('document.body.classList.contains("is-graph")'))
  check("clicking a node in the graph keeps the graph", app.includes("window.location.href = noteUrl(node.url)"))
  check("and so does opening a search result", app.includes("${noteUrl(note.url)}"))

  // a folder is not a note and has no graph view, so its links stay put
  const listPage = await read("arguments-for/index.html")
  check("list pages are unaffected", sidebarLinks(listPage).every((h) => !h.endsWith("/graph/")))

  // leaving by the breadcrumb still lands on the folder, not a graph
  const crumbs = graph.match(/<nav class="breadcrumbs"[\s\S]*?<\/nav>/)?.[0] ?? ""
  check("the breadcrumb still leads out to the folder", /href="[^"]*claims\/"/.test(crumbs), crumbs.replace(/\s+/g, " ").slice(0, 120))
}

console.log("the legend filters the graph")
{
  const dist = resolve(repoRoot, "dist")
  const read = (p) => readFile(resolve(dist, p), "utf8")
  const nodeGraph = await read("claims/jesus-existed/graph/index.html")
  const fullGraph = await read("graph/index.html")

  // the standing instructions are gone from both graph views
  for (const [name, html] of [["node graph", nodeGraph], ["full graph", fullGraph]]) {
    check(`${name} drops the explanatory paragraph`, !/<p class="lede">/.test(html))
  }

  // the legend is its own row after the heading, not crammed beside it
  for (const [name, html] of [["node graph", nodeGraph], ["full graph", fullGraph]]) {
    check(`${name} puts the legend row after the heading block`, /<\/div>\s*<div class="graph-tools">/.test(html), name)
    check(`${name} leads that row with the legend`, /<div class="graph-tools">\s*<ul class="legend"/.test(html), name)
    check(`${name} no longer stacks it beside the arrow`, !html.includes("graph-head-side"))
  }

  // every entry is a real control, on by default
  const toggles = [...fullGraph.matchAll(/<button type="button" class="legend-toggle" data-kind="([^"]+)" aria-pressed="([^"]+)">/g)]
  check("each category is a button", toggles.length >= 4, `${toggles.length} toggles`)
  // Every kind that is part of the argument map starts on. People do not:
  // there are more of them than of everything else, and they carry no
  // argument, so a graph that opened with them would be mostly reference.
  check(
    "every kind but the reference layers starts switched on",
    toggles.filter((m) => !["person", "term"].includes(m[1])).every((m) => m[2] === "true"),
  )
  check(
    "and People starts switched off",
    toggles.find((m) => m[1] === "person")?.[2] === "false",
    toggles.find((m) => m[1] === "person")?.[2] ?? "no People toggle",
  )
  check(
    "and so does the Glossary",
    toggles.find((m) => m[1] === "term")?.[2] === "false",
    toggles.find((m) => m[1] === "term")?.[2] ?? "no Glossary toggle",
  )
  // Read off SECTIONS rather than written out here: the legend, the tree and
  // the overview all take that one order, and reordering the vault should not
  // fail a check that is about the toggles carrying a kind at all.
  check(
    "and carry the kind the graph filters by, in the vault's own order",
    toggles.map((m) => m[1]).join(",") === SECTIONS.map((s) => s.kind).join(","),
    toggles.map((m) => m[1]).join(","),
  )

  // the drawing side has to honour it, links included
  const graphSource = await readFile(resolve(repoRoot, "site/assets/graph.js"), "utf8")
  // A hidden category leaves the data before the layout runs, not after. Drawn
  // and then removed, its notes still hold their places in the ring the layout
  // starts from, and the ones left sit around the hole.
  check("a hidden category is filtered before the layout", /const shown = kinds \? ofKinds\(data, kinds, seeded\) : data/.test(graphSource))
  check("and before the walk out from the focus", /neighbourhood\(shown, seeds, depth\)/.test(graphSource))
  check(
    "hiding a category drops the links through it",
    graphSource.includes("kept.has(l.source) && kept.has(l.target)"),
  )
  check("and hiding everything says so rather than going blank", graphSource.includes("Every category is hidden"))
  check(
    "but never the note the graph was opened for",
    graphSource.includes("kinds.has(n.kind) || seeded.has(n.id)"),
  )

  const appSource = await client("graphs.js")
  check("the choice is remembered", appSource.includes("hiddenGraphKinds"))
  check(
    "it reaches graphs on pages without a legend",
    appSource.includes("for (const node of data.nodes) allKinds.add(node.kind)"),
  )
  // Same rule the tags filter follows: a different set of notes is a different
  // graph, so switching a category lays it out again rather than repainting it.
  check("and every graph on the page is laid out again", /paintToggles\(\)\n\s+\/\/[\s\S]{0,160}?rebuild\(\)/.test(appSource))
  // The rail is small enough that the reference layer would crowd out the
  // argument, so it drops people whatever the legend is set to.
  check("the rail never carries the reference layers", /shown\.delete\(PERSON\)/.test(appSource) && /shown\.delete\(TERM\)/.test(appSource))
  check("and the full graphs start without them", /HIDDEN_BY_DEFAULT = \[PERSON, TERM\]/.test(appSource))
  check(
    "a reader who switches it on is remembered",
    appSource.includes("readSet(HIDDEN_KEY, HIDDEN_BY_DEFAULT)"),
  )

  // the shrink arrow matches the enlarge arrow: no border of its own
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const collapseRule = sheet.match(/\.graph-collapse \{[^}]*\}/)?.[0] ?? ""
  check("the shrink arrow has no border", !/border:/.test(collapseRule), collapseRule.replace(/\s+/g, " "))
}

console.log("the rail leads with the graph, and the enlarged view can shrink back")
{
  const dist = resolve(repoRoot, "dist")
  const read = (p) => readFile(resolve(dist, p), "utf8")

  const note = await read("claims/jesus-existed/index.html")
  const rail = note.match(/<aside class="sidebar-right">[\s\S]*?<\/aside>/)?.[0] ?? ""
  check("the rail has both panels", rail.includes("panel-graph") && rail.includes("panel-toc"))
  check(
    "the graph sits above the contents",
    rail.indexOf("panel-graph") < rail.indexOf("panel-toc"),
    `graph at ${rail.indexOf("panel-graph")}, contents at ${rail.indexOf("panel-toc")}`,
  )

  // the shrink control mirrors the enlarge arrow it came from
  const collapse = (html) => {
    const m = html.match(/<a class="panel-expand graph-collapse" href="([^"]*)" aria-label="([^"]*)"/)
    return m ? { href: m[1], label: m[2] } : null
  }

  const nodeGraph = await read("claims/jesus-existed/graph/index.html")
  const shrink = collapse(nodeGraph)
  check("the enlarged view has a shrink control", shrink !== null)
  check("it returns to that note's text", shrink?.href === "../../../claims/jesus-existed/", String(shrink?.href))
  check("and says so", /Back to the text/.test(shrink?.label ?? ""), String(shrink?.label))
  const headAt = nodeGraph.indexOf("class=\"graph-head\"")
  const legendAt = nodeGraph.indexOf("<ul class=\"legend\"")
  const arrowAt = nodeGraph.indexOf("class=\"panel-expand graph-collapse\"")
  const mountAt = nodeGraph.indexOf("class=\"graph-full graph-mount\"")
  check("the heading row holds nothing but the heading", headAt >= 0 && legendAt > headAt, `head ${headAt}, legend ${legendAt}`)
  check("the shrink control takes the end of the legend row", arrowAt > legendAt, `legend ${legendAt}, arrow ${arrowAt}`)
  check("and the graph follows the whole row", mountAt > arrowAt, `arrow ${arrowAt}, mount ${mountAt}`)

  const fullGraph = await read("graph/index.html")
  const shrinkFull = collapse(fullGraph)
  check("the whole vault view has one too", shrinkFull !== null)
  check("returning to the overview", shrinkFull?.href === "../", String(shrinkFull?.href))

  // enlarge and shrink are a round trip
  const railPanel = note.match(/<section class="panel panel-graph">[\s\S]*?<\/section>/)?.[0] ?? ""
  const enlarge = railPanel.match(/class="panel-expand" href="([^"]*)"/)?.[1]
  check("enlarging and shrinking lead back to each other", enlarge === "../../claims/jesus-existed/graph/", String(enlarge))

  // The two arrows are a pair, so they go away together. Below the breakpoint
  // that drops the rail there is nothing left to enlarge from, and a lone
  // shrink arrow is half a control.
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const noRail = sheet.match(/@media \(max-width: 1260px\) \{[\s\S]*?\r?\n\}/)?.[0] ?? ""
  check("the rail is dropped at a breakpoint of its own", /\.sidebar-right \{[^}]*display: none/.test(noRail))
  check("and the shrink arrow goes with it", /\.graph-collapse \{[^}]*display: none/.test(noRail), noRail.replace(/\s+/g, " "))
  // Which only works because the header always offers the same trip.
  check(
    "leaving the header switch as the way back",
    nodeGraph.includes('<a class="view-tab" href="../../../claims/jesus-existed/"'),
    nodeGraph.match(/<a class="view-tab"[^>]*>/)?.[0] ?? "no text tab",
  )
}

console.log("the sidebar preview can be enlarged")
{
  const dist = resolve(repoRoot, "dist")
  const read = (p) => readFile(resolve(dist, p), "utf8")
  const panel = (html) => html.match(/<section class="panel panel-graph">[\s\S]*?<\/section>/)?.[0] ?? ""
  const expandHref = (html) => panel(html).match(/class="panel-expand" href="([^"]*)"/)?.[1] ?? null

  const note = await read("evidence/mesha-stele/index.html")
  check("the preview has an enlarge control", expandHref(note) !== null)
  check(
    "it opens that note's graph, not the whole vault",
    expandHref(note) === "../../evidence/mesha-stele/graph/",
    String(expandHref(note)),
  )
  check(
    "it is labelled for a screen reader",
    /class="panel-expand"[^>]*aria-label="Enlarge the graph for Mesha Stele"/.test(panel(note)),
  )
  check(
    "it takes the end of the row above the preview",
    /<div class="panel-head">\s*<h2>[^<]*<\/h2>\s*<a class="panel-expand"/.test(panel(note)),
    panel(note).replace(/\s+/g, " ").slice(0, 150),
  )
  check("the overview is still one click away", panel(note).includes("See the overview"))

  // Enlarging the preview opens whatever that page is about. A section preview
  // used to show the whole map and enlarge to it, which made the rail the one
  // place on the page that had not heard of the section.
  for (const [page, expected, aboutSomething] of [
    ["index.html", "graph/", false],
    ["arguments-for/index.html", "../arguments-for/graph/", true],
    ["tags/historicity/index.html", "../../tags/graph/?tags=historicity", true],
  ]) {
    const html = await read(page)
    check(`${page} enlarges to its own graph`, expandHref(html) === expected, String(expandHref(html)))
    check(
      `${page} ${aboutSomething ? "offers the whole map besides" : "does not repeat itself with a second link"}`,
      panel(html).includes("See the overview") === aboutSomething,
    )
  }

  const section = await read("arguments-for/index.html")
  const mount = (html) => panel(html).match(/<div class="graph-mount graph-rail"[^>]*>/)?.[0] ?? ""
  check("a section previews itself", /data-graph="local" data-kind="argument-for"/.test(mount(section)), mount(section))
  check(
    "on hover labels, since a panel that size cannot name twenty notes at once",
    /data-labels="hover"/.test(mount(section)),
    mount(section),
  )
  check("the overview still previews everything", /data-graph="global"/.test(mount(await read("index.html"))))
  // A tag used to preview the whole vault and enlarge to it, which left the
  // rail as the one part of the page that had not heard of the tag.
  const tagRail = mount(await read("tags/historicity/index.html"))
  check("a tag previews the notes under it", /data-focus-list="\|[^"]+\|"/.test(tagRail), tagRail)
  check("on hover labels, for the same reason a section does", /data-labels="hover"/.test(tagRail), tagRail)
}

console.log("the two whole-vault links look the same")
{
  // Setting the colour on the paragraph loses to the global link rule, so the
  // anchor itself has to carry it. That is what made one of these two identical
  // links come out accent coloured while the other stayed muted.
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const footRule = sheet.match(/\.graph-foot a \{[^}]*\}/)?.[0] ?? ""
  const panelRule = sheet.match(/\.panel-link \{[^}]*\}/)?.[0] ?? ""
  const colourOf = (rule) => rule.match(/color:\s*(var\([^)]*\))/)?.[1] ?? null

  check("the graph view link colours the anchor, not its wrapper", colourOf(footRule) !== null, footRule.replace(/\s+/g, " "))
  check(
    "and matches the same link in the sidebar",
    colourOf(footRule) === colourOf(panelRule),
    `${colourOf(footRule)} vs ${colourOf(panelRule)}`,
  )
}

console.log("a note's two views share one heading")
{
  const dist = resolve(repoRoot, "dist")
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const text = await readFile(resolve(dist, "claims/jesus-existed/index.html"), "utf8")
  const graph = await readFile(resolve(dist, "claims/jesus-existed/graph/index.html"), "utf8")

  // The graph is a second view of the same note, not a page of its own, so the
  // heading has to stay put when the reader switches to it. The graph view used
  // to carry a category dot and a smaller size of its own, which pushed the
  // title right and up the moment you switched.
  const heading = (html) => html.match(/<h1[^>]*>[\s\S]*?<\/h1>/)?.[0] ?? ""
  const crumbs = (html) => html.match(/<nav class="breadcrumbs"[\s\S]*?<\/nav>/)?.[0] ?? ""

  check("the text view has a heading", heading(text).length > 0, heading(text))
  check("the graph view renders the same one", heading(text) === heading(graph), `${heading(text)} vs ${heading(graph)}`)
  // The links differ by a level of ../, since the graph view sits one deeper.
  // What the reader sees is what has to match.
  const trail = (html) => crumbs(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
  check("with the same breadcrumbs above it", trail(text) === trail(graph), `${trail(text)} vs ${trail(graph)}`)

  // Matching markup is only half of it: a size set on the graph view alone
  // moves the title just as surely as a different tag would.
  const override = sheet.match(/body\.is-graph[^{]*\bh1\b[^{]*\{[^}]*\}/)?.[0] ?? ""
  check("and no rule resizes it on the graph view", override === "", override.replace(/\s+/g, " "))

  // Every page with two views now shares one heading between them, the root
  // included: it used to read "Theology" as a list and "Graph" as a map, which
  // named the subject in one view and the format in the other rather than
  // naming the page. Both say what the page is.
  const home = await readFile(resolve(dist, "index.html"), "utf8")
  const homeGraph = await readFile(resolve(dist, "graph/index.html"), "utf8")
  check("the root is named rather than labelled by its format", heading(home) === '<h1 class="page-title">Overview</h1>', heading(home))
  check("and its graph view says the same", heading(home) === heading(homeGraph), `${heading(home)} vs ${heading(homeGraph)}`)
  check("no page is titled after its format any more", !/<h1[^>]*>Graph<\/h1>/.test(homeGraph), heading(homeGraph))

  // One name for one destination. Everything that links to the root or names it
  // in a sentence uses it, so the reader never meets a second word for it.
  const named = [
    ["the tree row", home, /class="tree-home"><a[^>]*>(?:<svg[\s\S]*?<\/svg>)?([^<]+)</],
    ["the breadcrumb root", text, /<nav class="breadcrumbs"[^>]*><a[^>]*>([^<]+)</],
  ]
  for (const [where, html, pattern] of named) {
    check(`${where} calls it the overview`, html.match(pattern)?.[1].trim() === "Overview", html.match(pattern)?.[1])
  }
  check("and nothing reader facing still says vault", !/whole vault/.test(home + homeGraph + text + graph))

  // The site's own name still belongs to the site, not to a page in it.
  check("the header keeps the site name", /class="site-title"[^>]*>Theology</.test(home))
  check("and so does the root's browser tab", /<title>Theology<\/title>/.test(home), home.match(/<title>[^<]*<\/title>/)?.[0])
}

console.log("a section is somewhere you can be, in either view")
{
  const dist = resolve(repoRoot, "dist")
  const read = (p) => readFile(resolve(dist, p), "utf8")
  const list = await read("arguments-for/index.html")
  const graph = await read("arguments-for/graph/index.html")

  // Opening a folder used to leave nothing marked in the tree, because only the
  // notes and the home entry were ever compared against the current page.
  const head = (html) => html.match(/<li class="tree-folder[^"]*" data-folder="Arguments For">[\s\S]*?<\/a>/)?.[0] ?? ""
  for (const [name, html] of [["the list", list], ["its graph", graph]]) {
    check(`${name} marks the folder it is in`, /class="tree-folder is-current"/.test(html))
    check(`${name} marks it on the link too`, /class="tree-folder-name" href="[^"]*" aria-current="page"/.test(head(html)), head(html).replace(/\s+/g, " ").slice(-90))
  }
  check("and never marks two at once", (list.match(/tree-folder is-current/g) ?? []).length === 1)
  check("a note's page marks no folder", !/tree-folder is-current/.test(await read("claims/jesus-existed/index.html")))

  // The switch used to answer a folder with the whole vault.
  const otherTab = (html) => html.match(/<a class="view-tab" href="([^"]*)"/)?.[1]
  check("the list switches to that section's own graph", otherTab(list) === "../arguments-for/graph/", String(otherTab(list)))
  check("and the graph switches back to that list", otherTab(graph) === "../../arguments-for/", String(otherTab(graph)))

  // Every destination in the tree keeps the view you are reading in, so nothing
  // in there can drop you out of the graph. The tags used to be the one entry
  // that could, because there was no graph of them to keep you in.
  const tagsEntry = (html) => html.match(/<li class="tree-tags[^"]*"><a href="([^"]*)"/)?.[1]
  check(
    "the tags follow the same rule as everything else in the tree",
    tagsEntry(graph) === "../../tags/graph/" && tagsEntry(list) === "../tags/",
    `${tagsEntry(graph)} from the graph, ${tagsEntry(list)} from the list`,
  )
  const treeLinks = (html) => {
    const tree = html.match(/<nav class="tree"[\s\S]*?<\/nav>/)?.[0] ?? ""
    return [...tree.matchAll(/<a[^>]*href="([^"]*)"/g)].map((m) => m[1])
  }
  check("the tree has links to check", treeLinks(graph).length > 10, `${treeLinks(graph).length} links`)
  check(
    "in the graph view every one of them stays in it",
    treeLinks(graph).every((h) => h.endsWith("/graph/")),
    treeLinks(graph).filter((h) => !h.endsWith("/graph/")).join(", "),
  )
  check(
    "and in the text view none of them leave it",
    treeLinks(list).every((h) => !h.endsWith("/graph/")),
    treeLinks(list).filter((h) => h.endsWith("/graph/")).join(", "),
  )

  // Same heading in both, the way a note's two views are.
  const heading = (html) => html.match(/<h1[^>]*>[\s\S]*?<\/h1>/)?.[0] ?? ""
  check("both views carry the same heading", heading(list) === heading(graph), `${heading(list)} vs ${heading(graph)}`)

  // Seeded from the whole section rather than from one note in it.
  const data = await readGraphData()
  for (const kind of ["argument-for", "argument-against", "claim", "evidence"]) {
    const seeds = data.nodes.filter((n) => n.kind === kind).map((n) => n.id)
    const sub = neighbourhood(data, seeds, 1)
    const inSection = sub.nodes.filter((n) => n.hop === 0).length
    check(`${kind} starts from every note in it`, inSection === seeds.length, `${inSection} of ${seeds.length}`)
    check(`and reaches what they link out to`, sub.nodes.length > seeds.length, `${sub.nodes.length} nodes from ${seeds.length} seeds`)
  }
  check("one note on its own still works", neighbourhood(data, "Jesus Existed", 1).nodes.length > 0)
  check("and a section with nothing in it draws nothing", neighbourhood(data, [], 1).nodes.length === 0)
}

console.log("home is reachable and knows when it is current")
{
  const dist = resolve(repoRoot, "dist")
  const read = (p) => readFile(resolve(dist, p), "utf8")
  const home = await read("index.html")
  const fullGraph = await read("graph/index.html")
  const note = await read("claims/jesus-existed/index.html")

  const homeItem = (html) => html.match(/<li class="tree-home"><a href="([^"]*)"([^>]*)>/)
  check("the tree starts with Home", /<ul class="tree-root"><li class="tree-home">/.test(note))
  check("home links to the site root from a nested page", homeItem(note)?.[1] === "../../")
  check("home is marked current on the overview", homeItem(home)?.[2].includes('aria-current="page"'))
  check("and on the overview's graph view", homeItem(fullGraph)?.[2].includes('aria-current="page"'))
  check("but not while reading a note", !homeItem(note)?.[2].includes("aria-current"))
  check("the overview's Graph tab opens the whole vault", home.includes('href="graph/"'))
  check("and that page graphs everything, not one note", fullGraph.includes('data-graph="global"'))
}

console.log("tags are a way in, and they combine")
{
  const dist = resolve(repoRoot, "dist")
  const read = (p) => readFile(resolve(dist, p), "utf8")
  const index = await read("tags/index.html")
  const map = await read("tags/graph/index.html")
  const single = await read("tags/hell/index.html")
  const note = await read("claims/jesus-existed/index.html")
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const app = await client("tags.js")
  const graph = await readFile(resolve(repoRoot, "site/assets/graph.js"), "utf8")

  // It used to hang off the bottom of the sidebar under the whole tree, small
  // and grey, where it read as a footnote rather than as a way in.
  const order = [...note.matchAll(/<li class="(tree-home|tree-tags|tree-folder)[^"]*"/g)].map((m) => m[1])
  check(
    "the tags entry sits directly under Overview",
    order.slice(0, 3).join(",") === "tree-home,tree-tags,tree-folder",
    order.slice(0, 3).join(","),
  )
  check("and nothing is left hanging under the tree", !/<\/nav>\s*<a class="tree-tags"/.test(note))
  check("it is called All Tags", /class="tree-tags[^"]*"><a [^>]*>.*?All Tags<\/a>/.test(note))

  // And it took no mark when you were on it, so the one page the sidebar could
  // not answer for was the page you were reading.
  const entry = (html) => html.match(/<li class="tree-tags([^"]*)"><a href="[^"]*"([^>]*)>/)
  check("it is marked current on the tags index", entry(index)?.[2].includes('aria-current="page"'))
  check("and on the map of them", entry(map)?.[2].includes('aria-current="page"'))
  check("a single tag's page is marked there too", entry(single)?.[1].includes("is-current"))
  check(
    "but not while reading a note",
    !entry(note)?.[1].includes("is-current") && !entry(note)?.[2].includes("aria-current"),
  )
  check(
    "the mark is the violet the rest of the sidebar uses",
    /\.tree-tags a\[aria-current="page"\],\r?\n\.tree-tags\.is-current a \{\r?\n  background: var\(--accent-soft\);\r?\n  color: var\(--accent\);/.test(sheet),
  )

  // The heading used to be a bare <h1> with a lede under it, so it sat lower and
  // larger than the title on every other page.
  check("the title is the one every other page uses", /<h1 class="page-title">Tags<\/h1>/.test(index))
  check("with no lede under it", !/<div class="page page-tags">[\s\S]*?<p class="lede"/.test(index))

  // Everything the filter needs is in the page: the chips carry the notes they
  // cover, so a combination costs no fetch and no navigation, and the map view
  // can say how many came through without a list of notes to count.
  const chips = [...index.matchAll(/<a class="tag-chip" href="([^"]*)" data-tag="([^"]*)" data-notes="([^"]*)"/g)]
  check("every tag is a chip", chips.length > 20, `${chips.length} chips`)
  check("and each is still a plain link to its own page, with no script", chips.every(([, href, tag]) => href.endsWith(`tags/${tag}/`)))
  check("each one carries the notes under it", chips.every(([, , , notes]) => /^\|[^|]+(\|[^|]+)*\|$/.test(notes)))
  // Delimited at both ends so one title can never be matched by half of another.
  check("the filter tests a whole title, not the start of one", app.includes('chip.dataset.notes.split("|").filter(Boolean)'))
  check("the map view carries the same chips", /data-notes="/.test(map) && !/class="tag-results"/.test(map))

  const resultList = index.match(/<div class="tag-results">[\s\S]*?<\/div>\s*<\/div>/)?.[0] ?? ""
  const rows = [...resultList.matchAll(/<li><a href="[^"]*" data-note="([^"]*)"/g)]
  // The tree lists every note in the vault, so it is what the filtered list has
  // to account for. One short means a note that can never be found by its tag.
  const inTree = [...(index.match(/<nav class="tree"[\s\S]*?<\/nav>/)?.[0] ?? "").matchAll(/data-note="/g)].length
  check("every note is in the list to be filtered", rows.length === inTree && inTree > 20, `${rows.length} rows for ${inTree} notes`)

  check("a tag can be matched with all the others or with any of them", /mode === "all"\r?\n\s*\? new Set/.test(app) && /: new Set\(sets\.flatMap/.test(app))
  check("the selection is read back out of the URL", /params\.get\("tags"\)/.test(app) && /params\.get\("match"\) === "any"/.test(app))
  // Back belongs to the page the reader came from, not to every chip they tried.
  check("picking a tag replaces the URL rather than stacking history", /history\.replaceState/.test(app) && !/history\.pushState/.test(app))
  check("and a tag that no longer exists is dropped from an old link", /filter\(\(t\) => covers\.has\(t\)\)/.test(app))

  // Arriving from a note's tag is how most readers get here, so that page says
  // the tags can be combined at all.
  check("a single tag's page leads back to the combination", /href="\.\.\/\.\.\/tags\/\?tags=hell"/.test(single))
  const linkcheck = await readFile(resolve(repoRoot, "site/linkcheck.mjs"), "utf8")
  check("and the link checker reads that as a page, not a folder", /split\(\/\[\?#\]\/\)/.test(linkcheck))

  // Two scroll windows: the tags stay in reach while the notes under them move.
  check("the page itself does not scroll", /body\.is-tags main \{\r?\n  overflow: hidden;/.test(sheet))
  check("the tags get a window of their own", /\.tag-picker \{[^}]*overflow-y: auto;/.test(sheet))
  check("and the notes take the rest of the column", /\.tag-results \{[^}]*flex: 1 1 auto;[^}]*overflow-y: auto;/.test(sheet))

  // Neither window is allowed to size itself from what is in it. The tags used
  // to shrink to their own content and the controls used to come and go, so
  // every pick nudged the list underneath somewhere else.
  check(
    "the tags box is a fixed share of the column, not its contents",
    /\.tag-picker \{[^}]*flex: 0 0 22%;/.test(sheet),
    sheet.match(/\.tag-picker \{[^}]*flex: [^;]*/)?.[0].split(/\r?\n/).pop() ?? "",
  )
  check("and it no longer shrinks to fit fewer tags", !/\.tag-picker \{[^}]*max-height:/.test(sheet))
  check("the picked tags sit on a row of their own", /<\/div>\s*<ul class="tag-selected"/.test(index))
  check("on one line that scrolls rather than growing", /\.tag-selected \{[^}]*height: 1\.75rem;[^}]*flex-wrap: nowrap;/.test(sheet))
  check("which a mouse can move, there being no scrollbar to grab", /chosen\.scrollLeft \+= event\.deltaY/.test(app))
  check("it says so when it is empty", index.includes('<li class="tag-hint">No tags selected</li>'))
  check("All, Any and Clear are always on the page", !/class="tag-mode"[^>]*hidden/.test(index) && !/class="tag-clear"[^>]*hidden/.test(index))
  check("and the script never takes them away again", !/modeBox\.hidden/.test(app) && !/clear\.hidden/.test(app))

  // The tags have two views like everything else the site can be on. Enlarging
  // the graph used to drop the reader on the overview with the combination
  // thrown away.
  check("the list switches to the map of the same tags", /<a class="view-tab" href="\.\.\/tags\/graph\/"/.test(index))
  check("and the map switches back to the list", /<a class="view-tab" href="\.\.\/\.\.\/tags\/"/.test(map))
  check("enlarging the rail stays with the tags", /class="panel-expand" href="\.\.\/tags\/graph\/"/.test(index))
  check("the map view carries the same controls the list does", /class="tag-picker"/.test(map) && /class="tag-mode"/.test(map) && /class="tag-selected"/.test(map))
  // Otherwise switching views, or going back to the tags from the tree, throws
  // away the combination the reader just built.
  check(
    "both switches carry the selection with them",
    /carriers\b[\s\S]*?\.view-switch a\.view-tab, \.panel-expand, \.tree-tags a/.test(app),
  )
  // The arrows are the other way between the two views, and they used to drop
  // the combination on the floor while the header switch kept it.
  check("so do the arrows that enlarge and shrink the graph", /\.panel-expand/.test(app))
  check("and so does the tree entry", /for \(const link of carriers\) link\.setAttribute\("href", `\$\{carrierPath\.get\(link\)\}\$\{search\}`\)/.test(app))
  // It has to happen on load as well as on a change, or a reader who arrives on
  // a shared link and switches views straight away loses what they arrived with.
  const paintBlock = app.match(/function paint\(\) \{[\s\S]*?\r?\n  \}/)?.[0] ?? ""
  check(
    "the rewrite belongs to the paint, not to the click",
    /writeUrl\(\)/.test(paintBlock) && /function writeUrl\(\) \{[\s\S]*?for \(const link of carriers\)/.test(app),
  )
  check("and the page paints once before anything is touched", /\r?\n  paint\(\)\r?\n\}/.test(app))

  // The map answers the picking the way a single note's graph answers the note:
  // what was picked, ringed, and what it links to. One hop in the rail, two on
  // the page that is only the map.
  check("the map is driven by the filter, not by the markup", /data-graph="tags"/.test(index) && /data-graph="tags" data-depth="2"/.test(map))
  check("the rail shows direct links only", /class="graph-mount graph-rail" data-graph="tags" data-labels="hover">/.test(index))
  const mounts = await client("graphs.js")
  check(
    "picking again rebuilds the map rather than repainting it",
    /for \(const graph of graphs\) graph\.destroy\(\)/.test(mounts) && /rebuild = build/.test(mounts),
  )
  check("the filter is what tells it which notes", /export function setTagFocus/.test(mounts) && /setTagFocus\(matched \? \[\.\.\.matched\] : null\)/.test(app))
  check("the notes it was given are what it focuses on", /if \(el\.dataset\.graph === "tags"\) return tagFocus/.test(mounts))
  // A combination no note carries is an empty graph. Reading an empty focus as
  // "no focus" would answer it with the whole vault instead.
  check("a combination nothing matches gives an empty map", /const subset = focus === null \? shown : neighbourhood\(shown, seeds, depth\)/.test(graph))
  check("and says why", /emptyLabel: driven \? "No note carries that combination\." : sourcedOnly\(\) \? "No sourced note here\." : undefined/.test(mounts))
  // The notice belongs to the mount that wrote it, or the next mount draws its
  // canvas underneath a message about a selection that is over.
  check("the notice goes when that mount does", /el\.innerHTML = `<p class="graph-empty">\$\{message\}<\/p>`[\s\S]*?destroy\(\) \{\r?\n\s*el\.innerHTML = ""/.test(graph))

  // What the two depths actually come to, against the real graph.
  const data = await readGraphData()
  const hell = chips.find(([, , tag]) => tag === "hell")?.[3].split("|").filter(Boolean) ?? []
  check("the tag really does cover more than one note", hell.length > 1, `${hell.length} notes`)
  const near = neighbourhood(data, hell, 1)
  const wider = neighbourhood(data, hell, 2)
  check("one hop out is smaller than two", near.nodes.length < wider.nodes.length, `${near.nodes.length} then ${wider.nodes.length}`)
  check("and two is smaller than the whole vault", wider.nodes.length < data.nodes.length, `${wider.nodes.length} of ${data.nodes.length}`)
  check("the picked notes are the ones ringed", hell.every((title) => near.nodes.some((n) => n.id === title && n.hop === 0)))
  check("and the second hop is marked so it can be faded back", wider.nodes.some((n) => n.hop === 2))
  check("nothing matched is nothing drawn", neighbourhood(data, [], 2).nodes.length === 0)

  // The map view gives the tags less room than the list view does, because the
  // graph is what that page is for.
  check(
    "the map view keeps its tags shorter than the list view",
    /\.page-tag-graph \.tag-picker \{\r?\n  flex-basis: 16%;/.test(sheet),
    sheet.match(/\.page-tag-graph \.tag-picker \{[^}]*/)?.[0].split(/\r?\n/).pop() ?? "",
  )
  // The legend row and the graph heading carry their own margins and the page
  // adds a gap on top, so the space under them was counted twice. On a phone
  // `body.is-graph .graph-tools` outranked a plain override and put the doubled
  // gap back, which is why these have to carry the body class as well.
  check(
    "the space under the heading and the legend is set past the is-graph rules",
    /body\.is-graph \.page-tag-graph \.graph-head \{\r?\n  margin-bottom: 0\.4rem;\r?\n\}\r?\nbody\.is-graph \.page-tag-graph \.graph-tools \{\r?\n  margin-bottom: 0\.5rem;/.test(sheet),
  )

  // The rows used to sit in equal bands, so the picked tags floated between the
  // controls and the notes instead of belonging to the controls, and the space
  // under them read as a hole.
  check(
    "the rows sit on a tight gap by default",
    /\.page-tags \{[^}]*gap: 0\.3rem;/.test(sheet) && /\.page-tag-graph \{\r?\n  gap: 0\.3rem;/.test(sheet),
  )
  check("the joint under the tags is the wider one", /\.tag-picker \{\r?\n  margin-bottom: 0\.5rem;/.test(sheet))
  // A group the filter emptied is display:none, but it is still the first
  // section in the markup, so `:first-of-type` zeroed its margin and not the
  // margin of the group the reader can actually see. Whenever Arguments For had
  // no match, whatever came first instead sat visibly lower than it should.
  check("the space between groups goes under each one", /\.tag-results \.list-section \{\r?\n  margin: 0 0 1\.4rem;/.test(sheet))
  check("so an emptied group takes no room at all", !/\.tag-results \.list-section:first-of-type/.test(sheet))
  // Set inside the element's own block, where the reset on its margin line
  // would otherwise flatten it and leave the row with only the bare gap.
  check("and the picked tags carry a small one of their own", /\.tag-selected \{[^}]*margin: 0 0 0\.25rem;/.test(sheet))

  // The title takes the room it takes everywhere else on the site, of which the
  // row gap is already part.
  const titleRule = sheet.match(/\.note-title,\r?\n\.page-title \{[^}]*margin: 0 0 ([\d.]+)rem;/)?.[1]
  check("the site gives a page title 0.7rem under it", titleRule === "0.7", String(titleRule))
  check(
    "and the tags spend the same, gap included",
    /\.page-tags \.page-title,\r?\n\.page-tag-graph \.graph-head \{\r?\n  margin-bottom: 0\.4rem;/.test(sheet) && titleRule === "0.7",
  )
  // The map view's heading is a wrapper round the same title. Left alone the
  // title adds its own margin inside it, and the tags start lower there than on
  // the list view for no reason the reader can see.
  check(
    "the heading wrapper is the only thing spending it on the map view",
    /\.page-tag-graph \.graph-head \.page-title \{\r?\n  margin-bottom: 0;/.test(sheet),
  )

  // Same shape on a phone, measured against the small viewport, so the two
  // windows stay the only things that scroll there too.
  const phone = sheet.slice(sheet.indexOf("@media (max-width: 820px)"))
  check("a phone holds the same fixed shape", /body\.is-tags \{\r?\n    height: 100vh;\r?\n    height: 100svh;\r?\n    overflow: hidden;/.test(phone))
  // A desktop can afford to give the list view more; a phone cannot, and two
  // views that differ there move the page under the reader when they switch.
  check(
    "and gives both views the same tags box, unlike a desktop",
    /\.tag-picker,\r?\n  \.page-tag-graph \.tag-picker \{\r?\n    flex-basis: 18%;/.test(phone),
  )
  check("where a tall screen gives the list view more", /\.tag-picker \{[^}]*flex: 0 0 22%;/.test(sheet))
}

console.log("the reader picks the reading font")
{
  const dist = resolve(repoRoot, "dist")
  const page = await readFile(resolve(dist, "claims/jesus-existed/index.html"), "utf8")
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const appSource = await client("theme.js")

  const picker = page.match(/<span class="font-picker">[\s\S]*?<\/span>/)?.[0] ?? ""
  const options = [...picker.matchAll(/<option value="([^"]+)">([^<]+)<\/option>/g)]

  check("the header carries the picker", picker.length > 0)
  check("with five faces to choose from", options.length === 5, `${options.length} options`)
  check("each one is named", options.every((o) => o[2].trim().length > 0), JSON.stringify(options.map((o) => o[2])))
  check("and it is labelled for a screen reader", picker.includes('aria-label="Reading font"'))

  // It belongs to the left of the search box, and after the view switch.
  const at = (needle) => page.indexOf(needle)
  check(
    "it sits between the view switch and search",
    at('class="view-switch"') < at('class="font-picker"') && at('class="font-picker"') < at('class="search-open"'),
  )

  // Every choice has to actually change something, or it is a dead entry.
  const stacks = new Map()
  for (const [, id] of options) {
    const head = ':root[data-font="' + id + '"] {'
    const at = sheet.indexOf(head)
    const rule = at === -1 ? "" : sheet.slice(at, sheet.indexOf("}", at))
    const from = rule.indexOf("--font-read:")
    stacks.set(id, from === -1 ? "" : rule.slice(from + "--font-read:".length, rule.indexOf(";", from)).trim())
  }
  check("every choice has a stack", [...stacks.values()].every((s) => s.length > 0), JSON.stringify([...stacks]))
  check(
    "no two choices are the same font",
    new Set(stacks.values()).size === stacks.size,
    JSON.stringify([...stacks.values()]),
  )
  check(
    "each stack ends in a generic family, so it always resolves",
    [...stacks.values()].every((s) => /(serif|sans-serif|monospace|cursive|fantasy)$/.test(s)),
    JSON.stringify([...stacks.values()]),
  )
  check(
    "and names more than one face, so a missing one still lands somewhere",
    [...stacks.values()].every((s) => s.split(",").length >= 3),
  )
  check("through the variable the body reads", /\.note-body \{[^}]*font-family: var\(--font-read\)/.test(sheet))
  check("and there is still a default for a reader who never picks", /:root \{[^}]*--font-read:/.test(sheet))

  // Chosen once, kept everywhere: applied before the page paints, not after.
  const headScript = page.match(/<script>[\s\S]*?<\/script>/)?.[0] ?? ""
  check("the choice is applied in the head, before the first paint", headScript.includes('localStorage.getItem("font")'))
  check(
    "only a name the site knows is applied",
    options.every((o) => headScript.includes(`"${o[1]}"`)) && headScript.includes("indexOf(f)>-1"),
  )
  // A phone header has no room for the name, so the closed control shows a
  // mark instead. Opening it still lists the faces in full.
  check("the closed control shrinks to a mark on a phone", sheet.includes('content: "Aa";'))
  // A tap leaves hover stuck on, and hover repaints the colour, so the picked
  // face's name was drawn over the mark until hover hid it too.
  check("and a stuck hover keeps it a mark", /\.font-select,\s*\.font-select:hover \{[^}]*color: transparent/.test(sheet))
  check("and the list it opens is still coloured for the theme", sheet.includes(".font-select option {"))
  check("the client remembers the next pick", appSource.includes('writeText("font", select.value)'))
  check(
    "and the control opens showing what is applied",
    appSource.includes("document.documentElement.dataset.font"),
  )
}

console.log("the header points back at the vault it is built from")
{
  const dist = resolve(repoRoot, "dist")
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const pages = ["index.html", "claims/jesus-existed/index.html", "arguments-for/index.html", "tags/index.html"]
  const html = await Promise.all(pages.map((p) => readFile(resolve(dist, p), "utf8")))

  const link = html[0].match(/<a class="icon-button github-link"[^>]*>/)?.[0] ?? ""
  check("the header carries the link", link.length > 0)
  check("it goes to the repository", link.includes('href="https://github.com/KadaXuanwu/Theology"'), link)
  check("it opens away from the page being read", link.includes('target="_blank"') && link.includes('rel="noopener"'))
  check("and it says what it is, having no words of its own", link.includes('aria-label="Source on GitHub"'))
  check(
    "every page carries it, not just the front one",
    html.every((h) => h.includes('class="icon-button github-link"')),
  )

  // Off site, so it sits past the controls that act on the page itself.
  const at = (needle) => html[0].indexOf(needle)
  check("it sits last in the row", at('class="icon-button theme-toggle"') < at('class="icon-button github-link"'))

  // The mark only reads as itself filled, so it is the one icon here that is
  // not drawn in stroke.
  const mark = html[0].match(/<svg class="icon icon-github"[^>]*>/)?.[0] ?? ""
  check("the mark is drawn solid", mark.includes('fill="currentColor"') && !mark.includes("stroke="), mark)

  // A phone header is already full. Below the width where an eighth thing
  // stops fitting the link is dropped rather than crushing what is beside it.
  check("and it is dropped where the line runs out of room", /max-width: 400px\) \{\s*\.github-link \{\s*display: none/.test(sheet))
}


console.log("the graph fits a phone screen")
{
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const phone = sheet.match(/@media \(max-width: 820px\) \{[\s\S]*?\r?\n\}/)?.[0] ?? ""
  // A selector can appear more than once in the block, grouped by what it is
  // doing, so this collects every declaration of it rather than the first.
  const rule = (selector) =>
    [...phone.matchAll(new RegExp(`\n  ${selector} \{[^}]*\}`, "g"))].map((m) => m[0]).join("")

  check("there is a phone breakpoint", phone.length > 0)

  // A phone is taller than it is wide and the browser's own bars eat into the
  // top and the bottom, so a graph given a share of the viewport ran off the
  // screen. The page is pinned to the small viewport instead, the height left
  // once those bars are showing, and the graph takes what the chrome does not.
  check("the graph page is measured against the small viewport", /100svh/.test(rule("body\.is-graph")))
  check("and does not scroll past it", /overflow: hidden/.test(rule("body\.is-graph")))
  check("the column inside it is pinned to that height too", /height: 100%/.test(rule("body\.is-graph main")))
  check(
    "so the graph is what is left over, not a share of the screen",
    !/height: [\d.]+(vh|svh|dvh)/.test(rule("\.graph-full")),
    rule("\.graph-full") || "no .graph-full rule",
  )
  // 20rem of graph does not fit under a phone header in landscape, and a floor
  // taller than the room left is the cut off bottom coming back.
  check("with no floor to push it off the bottom again", /min-height: 0/.test(rule("\.graph-full")))

  // Only the graph page is pinned. Every other page still scrolls.
  check("and every other page still scrolls", /height: auto/.test(rule("body")))

  // The card holds its text closer to its own edge on a phone than on a
  // desktop, and the two views have to agree on it. A reader switching between
  // the text and the graph would see the frame jump otherwise.
  const sideMargin = (selector) => rule(selector).match(/padding: \S+ (\S+)/)?.[1] ?? ""
  check("the text view has a phone side margin", sideMargin("main").length > 0, sideMargin("main"))
  check(
    "and the graph view uses the same one",
    sideMargin("main") === sideMargin("body\.is-graph main"),
    `${sideMargin("main")} vs ${sideMargin("body\.is-graph main")}`,
  )

  // The heading starts at the same height in both views, which means the column
  // above it is padded the same in both.
  const topPad = (selector) => rule(selector).match(/padding: (\S+)/)?.[1] ?? ""
  check(
    "the graph view starts the column level with the text view",
    topPad("main") === topPad("body\.is-graph main"),
    `${topPad("main")} vs ${topPad("body\.is-graph main")}`,
  )


  // The desktop title runs to three lines on the longest notes at 320px, and
  // the graph below pays for every one of them, so a phone gets a smaller one.
  // It has to come off the class both views share, or the graph view shrinks
  // its heading while the text view keeps the big one.
  const titleRule = [...phone.matchAll(/\n {2}([^{}]+?) \{([^}]*)\}/g)]
    .map(([, selector, body]) => ({ selector, body }))
    .find((r) => r.selector.includes(".note-title") && /font-size/.test(r.body))
  check("a phone gets a smaller title", titleRule !== undefined)
  check("sized by a rule the graph view reads too", titleRule?.selector.includes(".page-title") === true, titleRule?.selector ?? "")
  const phoneSize = Number(titleRule?.body.match(/font-size: ([\d.]+)rem/)?.[1])
  const deskFloor = Number(sheet.match(/\.note-title[^{]*\{[^}]*clamp\(([\d.]+)rem/)?.[1])
  check("and it is smaller than the size a desktop floors at", phoneSize < deskFloor, `${phoneSize}rem vs floor ${deskFloor}rem`)

  // Four categories do not fit on one row of a phone, so the legend wraps. The
  // rows are tightened through the line height rather than the padding, so each
  // toggle keeps the width that makes it easy to hit.
  check("the legend rows are pulled together", /row-gap: 0/.test(rule("\.legend")))
  check("through the line, not the padding", /line-height:/.test(rule("\.legend-toggle")))
  check(
    "so a toggle is no narrower to hit",
    Number(rule("\.legend-toggle").match(/padding: \S+ ([\d.]+)rem/)?.[1]) >= 0.4,
    rule("\.legend-toggle"),
  )
}

console.log("the contents always say where you are")
{
  const block = await client("toc.js")
  const app = await wholeClient()
  check("there is a contents block", block.length > 0)

  // It used to ask for a heading inside a band 10% to 25% down the viewport.
  // At the top of a page no heading is in that band, so nothing was marked
  // until the reader scrolled; and a heading jumped to lands above the band,
  // so the section after it got marked instead of the one asked for.
  check("no heading has to sit in a band to count", !/rootMargin/.test(block), block.match(/rootMargin[^,]*/)?.[0] ?? "")
  check("and the whole page no longer leans on the observer for this", !/IntersectionObserver/.test(app))

  // Something is marked before any scrolling happens.
  check("a section is marked as soon as the page is read", /\r?\n {2}mark\(asked \?\? current\(\)\)/.test(block), block.slice(-120))

  // A reader who clicks a link in the contents has named the section, so it is
  // marked outright rather than inferred from a scroll still in flight.
  check("clicking a link marks what it names", /hashchange[\s\S]*?if \(asked\) mark\(asked\)/.test(block))

  // On a desktop the middle column scrolls, not the page, and scroll does not
  // bubble, so a plain window listener would never hear it.
  check("it hears the column scrolling, not just the page", /"scroll", schedule, \{ capture: true/.test(block))

  // The line a heading has to reach is the one the browser scrolls it to, read
  // off the CSS rather than guessed, so the two cannot drift apart.
  check("the line it measures against comes from the scroll padding", /scrollPaddingTop/.test(block))
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  check("which the stylesheet does set", /scroll-padding-top:/.test(sheet))

  // At the bottom the remaining headings cannot reach the line, because there
  // is no scrolling left to bring them there.
  check("the end of the scroll is handled rather than left stuck", /atEnd/.test(block))
  check("and the reader's own choice settles it there", /if \(asked && onScreen\.includes\(asked\)\) return asked/.test(block))

  // The scrollport is the padding box, not the border box. The column draws a
  // border, so a line measured from getBoundingClientRect alone sits above where
  // the browser actually lands a heading, and the heading jumped to never counts
  // as having reached it: the section before it stays marked instead.
  check("the line clears the column's own border", /clientTop/.test(block), block.match(/const border = [^\r\n]*/)?.[0] ?? "no border term")
  check(
    "which the column really does draw",
    /\r?\nmain \{[^}]*border: [\d.]+px/.test(sheet),
    sheet.match(/\r?\nmain \{[^}]*?border: [^;]*/)?.[0].split(/\r?\n/).pop() ?? "no border on main",
  )
}

console.log("cached assets carry a content hash")
{
  // Without this a deploy leaves returning readers on the old JavaScript: the
  // files are served under a fixed name with a ten minute max-age, so a browser
  // that already has them keeps them. Every cacheable asset must change name
  // when its bytes change.
  const { readdir } = await import("node:fs/promises")
  const dist = resolve(repoRoot, "dist")
  const assetFiles = await readdir(resolve(dist, "assets"))
  const rootFiles = await readdir(dist)

  const hashed = /\.[a-f0-9]{10}\.(js|css|json)$/
  // The files of the chat are the one deliberate exception: the Worker fetches
  // them by a fixed URL and re-reads them on a timer, which is what lets the
  // notes change daily while the Worker itself is never redeployed. A hashed
  // name would mean redeploying the Worker for every edit to a note.
  const cacheable = [
    ...assetFiles.filter((f) => /\.(js|css)$/.test(f)).map((f) => `assets/${f}`),
    ...rootFiles.filter((f) => /\.json$/.test(f) && !f.startsWith("chat-")),
  ]

  check("found the cacheable assets", cacheable.length >= 4, cacheable.join(", "))
  check(
    "every one is content hashed",
    cacheable.every((f) => hashed.test(f)),
    cacheable.filter((f) => !hashed.test(f)).join(", ") || "all hashed",
  )

  const page = await readFile(resolve(dist, "graph/index.html"), "utf8")
  const referenced = [...page.matchAll(/(?:href|src)="[^"]*assets\/([^"]+)"/g)].map((m) => m[1])
  const missing = referenced.filter((f) => !assetFiles.includes(f))
  check("the html points at files that exist", missing.length === 0, missing.join(", "))
  check(
    "and at the hashed names, not the bare ones",
    referenced.filter((f) => /\.(js|css)$/.test(f)).every((f) => hashed.test(f)),
    referenced.join(", "),
  )
}

console.log("the reading column is a sheet on a page, not the page itself")
{
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const light = sheet.match(/^:root \{([\s\S]*?)^\}/m)?.[1] ?? ""
  const value = (name) => light.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1]?.trim() ?? ""

  const page = value("bg")
  const centre = value("bg-center")
  check("the light theme sets both", Boolean(page && centre), `${page} / ${centre}`)
  check("the column is not screen white", centre.toLowerCase() !== "#ffffff", centre)

  // The column is drawn as a card: a 7px border in the page colour around a
  // fill in the column colour. Put the two close together and it has no edge.
  const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const gap = channels(centre).map((c, i) => c - channels(page)[i])
  check("and it stands off the page it sits on", Math.min(...gap) >= 12, gap.join(","))

  const frame = sheet.match(/^main \{[^}]*\}/m)?.[0] ?? ""
  check("which is what the frame around it is for", /border: 7px solid var\(--bg\)/.test(frame))

  // The gap the ring around a node is painted in has to be the colour the
  // canvas is sitting on, or a ringed node wears a halo.
  const mount = sheet.match(/\.graph-mount \{[^}]*\}/)?.[0] ?? ""
  const graphSource = await readFile(resolve(repoRoot, "site/assets/graph.js"), "utf8")
  check("the graph is mounted on the surface colour", /background: var\(--surface\)/.test(mount))
  check("and paints the ring gap in the same one", graphSource.includes("ctx.strokeStyle = colors.surface"))
}

console.log("a link wears the colour of what it points at")
{
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const KINDS = ["argument-for", "argument-against", "claim", "evidence", "person", "term", "note"]

  const linear = (c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const luminance = (hex) => {
    const [r, g, b] = rgb(hex).map(linear)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }
  const hue = (hex) => {
    const [r, g, b] = rgb(hex).map((c) => c / 255)
    const max = Math.max(r, g, b)
    const span = max - Math.min(r, g, b)
    if (!span) return 0
    const raw = max === r ? ((g - b) / span) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4
    return (raw * 60 + 360) % 360
  }
  // The shorter way round the wheel, so 350 and 10 are twenty apart, not 340.
  const apart = (a, b) => {
    const d = Math.abs(a - b) % 360
    return Math.min(d, 360 - d)
  }

  // OKLab, so "how far apart do these two look" is one number instead of a
  // guess off three channels that do not weigh the same.
  const oklab = (hex) => {
    const [R, G, B] = rgb(hex).map(linear)
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ]
  }
  const chroma = (hex) => Math.hypot(oklab(hex)[1], oklab(hex)[2])
  const gap = (a, b) => {
    const [x, y] = [oklab(a), oklab(b)]
    return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
  }
  // Machado, Oliveira and Fernandes (2009) at full severity, in linear light.
  // Deutan and protan only: between them about one man in twelve, where tritan
  // is rarer than one in a thousand and drags a palette toward a blue that
  // helps nobody else.
  const CVD = {
    deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
    protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  }
  const byte = (c) => {
    const v = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055
    return Math.round(Math.min(1, Math.max(0, v)) * 255)
  }
  const through = (hex, kind) => {
    const m = CVD[kind]
    const [r, g, b] = rgb(hex).map(linear)
    const out = [
      m[0] * r + m[1] * g + m[2] * b,
      m[3] * r + m[4] * g + m[5] * b,
      m[6] * r + m[7] * g + m[8] * b,
    ]
    return "#" + out.map((c) => byte(c).toString(16).padStart(2, "0")).join("")
  }

  const themes = {
    light: sheet.match(/^:root \{([\s\S]*?)^\}/m)?.[1] ?? "",
    dark: sheet.match(/^:root\[data-theme="dark"\] \{([\s\S]*?)^\}/m)?.[1] ?? "",
  }
  const read = (theme, name) => themes[theme].match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1]?.trim() ?? ""
  const value = (name) => read("light", name)
  const page = value("bg-center")

  // No fill. That was the complaint that started this, and nothing about
  // colouring by kind is a reason to put one back.
  const wikilinkRules = [...sheet.matchAll(/(^|\n)(a\.wikilink[^{]*)\{([^}]*)\}/g)].map((m) => m[3])
  const filled = wikilinkRules.filter((body) => /background|padding|border-radius/.test(body))
  check("nothing fills an internal link", filled.length === 0, filled.join(" ").replace(/\s+/g, " ") || "none")

  // The kind colours were drawn as dots. Read as words they have to clear the
  // line for body text, which none of them did before these were derived, and
  // they have to clear it by the same margin: one kind at 7:1 among others at
  // 4.6:1 reads as emphasis rather than as a kind.
  for (const theme of ["light", "dark"]) {
    const ground = read(theme, "bg-center")
    const ratios = KINDS.map((kind) => contrast(read(theme, `link-${kind}`), ground))
    for (const [i, kind] of KINDS.entries()) {
      check(`${kind} reads on the ${theme} page`, ratios[i] >= 4.5, `${ratios[i].toFixed(2)}:1`)
    }
    check(`and no kind shouts over another there`, Math.max(...ratios) - Math.min(...ratios) < 0.5)
  }
  const ratios = KINDS.map((kind) => contrast(value(`link-${kind}`), page))

  // Derived, not invented: a link has to be the colour of the dot it goes to,
  // or the prose and the tree stop agreeing.
  for (const theme of ["light", "dark"]) {
    const drifted = KINDS.filter((kind) => apart(hue(read(theme, `link-${kind}`)), hue(read(theme, kind))) > 6)
    check(`each is the hue of the kind it belongs to in ${theme}`, drifted.length === 0, drifted.join(", ") || "all in step")
  }

  // A dot is the only thing saying which kind a circle in the graph is, so the
  // four have to survive the two common kinds of colour blindness. Hue alone
  // does not: both flatten it, and four hues on one lightness collapse to two
  // or three shapes of the same grey. The lightness spacing in the palette is
  // what this is measuring, and it is the reason the four are not all equally
  // bright. 0.09 in OKLab is about the gap between two neighbouring greys on a
  // ten step ramp: small, but never "did that just move".
  // The grey is outside the four the map is made of: a person, a term and a
  // note from an unknown folder are reference, not a step in an argument, and
  // they are meant to read as the same kind of thing.
  const four = KINDS.filter((k) => !["note", "person", "term"].includes(k))
  for (const theme of ["light", "dark"]) {
    for (const eyes of ["deutan", "protan"]) {
      let worst = Infinity
      let worstPair = ""
      for (let i = 0; i < four.length; i++) {
        for (let j = i + 1; j < four.length; j++) {
          const d = gap(through(read(theme, four[i]), eyes), through(read(theme, four[j]), eyes))
          if (d < worst) [worst, worstPair] = [d, `${four[i]}/${four[j]}`]
        }
      }
      check(`the ${theme} dots stay apart through ${eyes} eyes`, worst >= 0.09, `${worstPair} ${worst.toFixed(3)}`)
    }
  }

  // A dot is a graphic, not text, so the line it has to clear is 3:1 against
  // whatever it is drawn on. The graph paints on the surface colour.
  for (const theme of ["light", "dark"]) {
    const ground = read(theme, "surface")
    const dim = KINDS.filter((k) => contrast(read(theme, k), ground) < 3)
    check(`every ${theme} dot stands off the canvas`, dim.length === 0, dim.join(", ") || "all clear")
  }

  // A source is the link that is not a node. It used to be told apart by being
  // a fifth hue, which is the wrong signal: every other colour in the prose
  // names a kind, so a fifth colour reads as a fifth kind. It is ink now, and
  // carries no hue worth the name.
  for (const theme of ["light", "dark"]) {
    const out = read(theme, "link-out")
    const kinds = four.map((k) => chroma(read(theme, `link-${k}`)))
    check(`the ${theme} link off the site carries no hue`, chroma(out) < 0.04, `chroma ${chroma(out).toFixed(3)}`)
    // Ink against pigment, not one pigment against four. An achromatic colour
    // can only ever sit about one chroma away from a coloured one, so the test
    // that means anything is how much colour each of them holds.
    check(
      `and holds a fraction of the colour a kind does`,
      Math.min(...kinds) > 3 * chroma(out),
      `${chroma(out).toFixed(3)} against ${Math.min(...kinds).toFixed(3)} at the quietest kind`,
    )
  }
  const out = value("link-out")
  check("which reads on the page too", contrast(out, page) >= 4.5, `${contrast(out, page).toFixed(2)}:1`)
  check("and is never the quiet one", contrast(out, page) >= Math.min(...ratios))

  // With no hue to carry it, the only thing left telling a source from the
  // words around it is weight, and ink at the prose's own weight vanishes into
  // the prose. So it takes the strongest ink the page has: the darkest on
  // paper, the brightest on the dark side, either way a step off the reading
  // ink rather than a shade of it.
  for (const theme of ["light", "dark"]) {
    const ink = read(theme, "ink-read")
    const prose = ink.startsWith("#") ? ink : read(theme, "muted")
    const step = contrast(read(theme, "link-out"), prose)
    check(`the ${theme} source steps off the reading ink`, step >= 1.3, `${step.toFixed(2)}:1 against the prose`)
  }

  // Six colours in three palettes: the light block, and the dark one twice
  // over, once for the toggle and once for the system setting.
  for (const name of [...KINDS.map((k) => `link-${k}`), "link-out"]) {
    check(`both themes set --${name}`, (sheet.match(new RegExp(`--${name}:`, "g")) ?? []).length === 3)
  }

  // With the hue gone, everything telling a source from a node is something
  // that does not need eyes for colour: the arrow after it, and an underline
  // drawn at nearly full strength where a node's is a tint of its own hue.
  check("the underline stays on", !/text-decoration:\s*none/.test(sheet.match(/^a \{[^}]*\}/m)?.[0] ?? ""))
  check("and the arrow stays on a link off the site", /^a\.external::after \{/m.test(sheet))
  const mix = (rule) => Number(sheet.match(rule)?.[1]?.match(/var\(--link\) (\d+)%/)?.[1] ?? 0)
  const bothLinks = mix(/^a\.wikilink,\r?\na\.external \{([^}]*)\}/m)
  // Not `^a\.external \{`: that line also ends the selector list above, so it
  // would read the shared rule's underline back as the outward one's.
  const outward = mix(/a\.external \{([^}]*--link:[^}]*)\}/)
  check("the outward underline is the firmer of the two", outward > bothLinks, `${outward}% against ${bothLinks}%`)

  // The prose is not the only place a kind's colour becomes a word. The pill
  // under a note's title was drawn in the dot's colour at 12px, which is 4:1
  // on the page and under the line for text that size.
  const pill = sheet.match(/^\.pill-kind\[data-kind\] \{[^}]*\}/m)?.[0] ?? ""
  check("the kind pill takes the readable colour, not the dot", /color: var\(--link\)/.test(pill), pill.replace(/\s+/g, " ") || "no rule")

  // A wikilink with nothing behind it is not a link and must not be drawn as
  // one of the kinds, which is what it used to borrow.
  const brokenRule = sheet.match(/^\.wikilink\.is-broken \{[^}]*\}/m)?.[0] ?? ""
  check("a broken one wears no kind's colour", !KINDS.some((k) => brokenRule.includes(`var(--${k})`)), brokenRule.replace(/\s+/g, " "))

  // The gold still means something, just not this. Tags and search hits keep it.
  check("the highlight is still spent somewhere", (sheet.match(/var\(--highlight/g) ?? []).length >= 3)

  // And the pages really do carry the kind the colour is read from.
  const built = await readFile(resolve(repoRoot, "dist/arguments-for/religious-experience-is-evidence-for-god/index.html"), "utf8")
  const tagged = [...built.matchAll(/<a class="wikilink"[^>]*data-kind="([^"]+)"/g)].map((m) => m[1])
  check("every wikilink on a page names its kind", tagged.length > 0, `${tagged.length} tagged`)
  check("and names one the stylesheet knows", tagged.every((k) => KINDS.includes(k)), [...new Set(tagged)].join(", "))
}

console.log("a finger gets the highlight a cursor gets for free")
{
  const graphSource = await readFile(resolve(repoRoot, "site/assets/graph.js"), "utf8")
  const down = graphSource.match(/function onPointerDown\([\s\S]*?\n  \}/)?.[0] ?? ""
  check("taking hold of a node hovers it", /dragging = node[\s\S]*?hovered = node/.test(down))

  // Touch never clears a hover by moving away from it, so every way out of a
  // drag has to put it down again.
  check("letting go on a touch screen drops it", /event\.pointerType === "touch" && hovered/.test(graphSource))
  const pinchStart = graphSource.match(/function startPinch\([\s\S]*?\n  \}/)?.[0] ?? ""
  check("and a second finger arriving drops it too", /if \(hovered === dragging\) hovered = null/.test(pinchStart))
}

console.log("the sidebar keeps its scrolling to itself")
{
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  // On a phone the tree is a panel floating over the page. Reaching the bottom
  // of it used to hand the scroll on to the page underneath, so a reader
  // looking for a note carried on past the end of the tree into a page they
  // could not see and had not asked for.
  check("the tree does not hand its scroll on when it runs out", /\.sidebar \{[^}]*overflow-y: auto;\r?\n  overscroll-behavior: contain;/.test(sheet))
  // The same rule every other scrollport on the site already carries.
  for (const [name, rule] of [
    ["the reading column", /\r?\nmain \{[^}]*overscroll-behavior: contain;/],
    ["the tag picker", /\.tag-picker \{[^}]*overscroll-behavior: contain;/],
    ["the filtered notes", /\.tag-results \{[^}]*overscroll-behavior: contain;/],
  ]) {
    check(`and so does ${name}`, rule.test(sheet))
  }
}

console.log("the tree comes back to the note you are reading")
{
  const block = await client("tree.js")
  check("the tree looks for the entry the page marks", block.includes('aria-current="page"'))
  check("it scrolls the tree, not the page", block.includes("sidebar.scrollTop +="))
  check("only when the tree has somewhere to scroll", block.includes("sidebar.scrollHeight <= sidebar.clientHeight"))
  check("and never at an entry a collapsed folder is hiding", block.includes("item?.height"))

  // Every page marks its own entry, which is the thing this has to find.
  const built = await readFile(resolve(repoRoot, "dist/claims/index.html"), "utf8")
  const tree = built.match(/<aside class="sidebar"[\s\S]*?<\/aside>/)?.[0] ?? ""
  const marked = tree.match(/aria-current="page"/g) ?? []
  check("a page really does mark one", marked.length === 1, `${marked.length} marked`)
}

console.log("the tree stays where the reader left it")
{
  // Clicking an entry is a full page load. The tree used to come back at the
  // top and then scroll just far enough to show the entry, so whatever was
  // clicked landed at the bottom edge of the list every time.
  const store = new Map()
  globalThis.sessionStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  }

  // A tree 3000 tall in a box 600 tall, with the current entry 1400 down it.
  const tree = (entryAt) => {
    const sidebar = {
      scrollTop: 0,
      scrollHeight: 3000,
      clientHeight: 600,
      getBoundingClientRect: () => ({ top: 0, bottom: 600 }),
      querySelector: () => ({
        getBoundingClientRect: () => ({ top: entryAt - sidebar.scrollTop, bottom: entryAt + 24 - sidebar.scrollTop, height: 24 }),
      }),
    }
    return sidebar
  }
  const page = () => {
    const heard = {}
    return { addEventListener: (name, fn) => (heard[name] = fn), leave: () => heard.pagehide() }
  }

  const before = tree(1400)
  const leaving = page()
  keepScroll(before, leaving)
  before.scrollTop = 1200
  leaving.leave()

  const after = tree(1400)
  keepScroll(after, page())
  showCurrent(after)
  check("the next page opens the tree at the same place", after.scrollTop === 1200, String(after.scrollTop))

  // A note opened from a link in the text can be anywhere in the tree.
  const elsewhere = tree(2500)
  keepScroll(elsewhere, page())
  showCurrent(elsewhere)
  const top = 2500 - elsewhere.scrollTop
  check("an entry that is still out of view is brought into it", top >= 0 && top + 24 <= 600, String(elsewhere.scrollTop))

  store.set("treeScroll", "not a number")
  const garbage = tree(100)
  keepScroll(garbage, page())
  check("garbage in storage leaves the tree at the top", garbage.scrollTop === 0, String(garbage.scrollTop))

  globalThis.sessionStorage = {
    getItem() {
      throw new Error("blocked")
    },
    setItem() {
      throw new Error("blocked")
    },
  }
  const blocked = tree(1400)
  const blockedPage = page()
  keepScroll(blocked, blockedPage)
  blockedPage.leave() // must not throw
  showCurrent(blocked)
  check("blocked storage falls back to finding the entry", blocked.scrollTop > 0, String(blocked.scrollTop))
  delete globalThis.sessionStorage

  const order = (await client("tree.js")).match(/export function initTree\(\) \{[\s\S]*?\n\}/)?.[0] ?? ""
  check(
    "folders collapse first, then the place is put back, then the entry is found",
    /initFolders\(\)[\s\S]*keepScroll\(sidebar\)[\s\S]*showCurrent\(sidebar\)/.test(order),
  )
}

console.log("a preview waits to be asked for")
{
  const appSource = await client("preview.js")
  const delay = Number(appSource.match(/const PREVIEW_DELAY = (\d+)/)?.[1])
  check("the hover preview has a named delay", Number.isFinite(delay), String(delay))
  // Long enough that a cursor crossing links on its way somewhere else opens
  // none of them, short enough that stopping on one still feels answered.
  check("which is long enough not to fire in passing", delay >= 450, `${delay}ms`)
  check("and short enough to still feel like hovering", delay <= 700, `${delay}ms`)
  check(
    "the timer is the only thing that opens it",
    appSource.includes("setTimeout(() => showPreview(link), PREVIEW_DELAY)"),
  )
}

console.log("the mark on a jump target is still readable text")
{
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")

  const linear = (c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map(linear)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
    return (hi + 0.05) / (lo + 0.05)
  }
  // The flash is a translucent wash, so what the reader actually sees is it
  // composited onto the page behind it, not the token on its own.
  const over = (fg, alpha, bg) => bg.map((c, i) => c * (1 - alpha) + fg[i] * alpha)

  // OKLab, so "how far apart do these two look" is one number rather than a
  // guess off three channels that do not weigh the same.
  const oklab = (rgb) => {
    const [R, G, B] = rgb.map(linear)
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
    const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
    const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ]
  }
  const apart = (a, b) => {
    const [x, y] = [oklab(a), oklab(b)]
    return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
  }

  const rgba = (block, name) => {
    const m = sheet.slice(sheet.indexOf(block)).match(
      new RegExp(`--${name}: rgba\\((\\d+), (\\d+), (\\d+), ([0-9.]+)\\)`),
    )
    return m ? { rgb: [+m[1], +m[2], +m[3]], alpha: +m[4] } : null
  }
  const solid = (block, name) => {
    const m = sheet.slice(sheet.indexOf(block)).match(new RegExp(`--${name}: (#[0-9a-f]{6})`))
    return m ? hex(m[1]) : null
  }

  // Worst case in each theme: the footnote list is set in --muted, which is the
  // softer of the two inks, and the flash sits on the page background.
  const themes = [
    { name: "light", block: ":root {", page: "bg", ink: "muted" },
    { name: "dark", block: ':root[data-theme="dark"] {', page: "bg", ink: "muted" },
  ]

  for (const t of themes) {
    const flash = rgba(t.block, "flash")
    check(`${t.name} defines a flash colour`, flash !== null)
    if (!flash) continue
    const behind = solid(t.block, t.page)
    const ink = solid(t.block, t.ink)
    const ratio = contrast(over(flash.rgb, flash.alpha, behind), ink)
    // The gold this replaced came out at 1.54:1 in dark, which is why a
    // citation was unreadable for the three seconds it was marked.
    check(`${t.name} keeps the citation readable while it is marked`, ratio >= 4.5, `${ratio.toFixed(2)}:1`)
    // It also has to be visible, or marking the landing spot achieves nothing.
    // Not a contrast ratio: the paper wash shifts hue at nearly the same
    // lightness, which a ratio cannot see. It scored 1.10:1 and read as
    // invisible while being plainly there. OKLab distance is what the rest of
    // this file uses for how far apart two colours look, and the bar is the gap
    // the site's own hover state already opens.
    const seen = apart(over(flash.rgb, flash.alpha, behind), behind)
    const hover = apart(solid(":root {", "bg-soft"), solid(":root {", "bg"))
    check(
      `${t.name} makes the mark at least as visible as a hover`,
      seen >= hover,
      `${seen.toFixed(4)} vs ${hover.toFixed(4)}`,
    )
  }
}

console.log("a jump between a marker and its citation says where it landed")
{
  const source = await client("footnotes.js")
  const css = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")

  // The old rule was `li:target`, which stays on for as long as the URL keeps
  // the hash. One citation sat permanently brighter than the rest of the list,
  // and clicking the same marker a second time did nothing, because the target
  // had not changed.
  check("nothing stays lit off the URL", !/\.footnotes li:target/.test(css))

  const ms = Number(source.match(/const FLASH_MS = (\d+)/)?.[1])
  check("the mark has a named lifetime", Number.isFinite(ms), String(ms))
  check("about three seconds lit, then a fade", ms >= 3500 && ms <= 6000, `${ms}ms`)

  const keyframes = css.match(/@keyframes fn-flash [\s\S]*?\n\}/)?.[0] ?? ""
  check("it holds before it fades", /0%,\s*6\d%/.test(keyframes), keyframes.slice(0, 60))
  check("and the css runs as long as the timer", /animation: fn-flash 4\.5s/.test(css))

  // Reduced motion gets no fade, so the class has to come off on a timer rather
  // than on animationend, or the mark would never leave.
  check("reduced motion still ends", /prefers-reduced-motion[\s\S]{0,200}animation: none/.test(css))
  check("a timer is what removes it", source.includes("classList.remove(\"fn-flash\")") && source.includes("FLASH_MS"))

  // Jumping twice to the same place has to restart the animation, and it will
  // not unless the class comes off and the element is reflowed in between.
  check("a repeat jump restarts the mark", source.includes("void target.offsetWidth"))

  check("going down to the citation marks it", source.includes("flash(document.getElementById(`fn-${ref.dataset.fn}`))"))
  check("coming back up marks the number", source.includes("event.target.closest(\".fn-back\")"))
  // Clicking the same link twice fires no hashchange, so the click handlers
  // cannot be left to it. A link from outside has nothing else.
  check("and arriving from outside is marked too", source.includes("addEventListener(\"hashchange\""))
}

console.log("a reference marker sits at the end of what it supports")
{
  const { readdir } = await import("node:fs/promises")
  const vault = resolve(repoRoot, "Theology")
  const folders = (await readdir(vault, { withFileTypes: true })).filter((e) => e.isDirectory())
  const stray = []

  for (const folder of folders) {
    const files = (await readdir(resolve(vault, folder.name))).filter(
      (f) => f.endsWith(".md") && !f.startsWith("_"),
    )
    for (const file of files) {
      const lines = (await readFile(resolve(vault, folder.name, file), "utf8")).split(/\r?\n/)
      lines.forEach((line, i) => {
        if (line.startsWith("[^")) return // the citation itself, not a marker
        for (const match of line.matchAll(/\[\^[^\]]+\]/g)) {
          const before = line.slice(0, match.index).trimEnd()
          // A marker belongs after the punctuation that closes the thought it
          // supports. Dropped mid-sentence it reads as a number welded into the
          // prose, which is exactly what moving citations out was meant to fix.
          if (!before || /[.,;:!?"'\)\]]$/.test(before)) continue
          stray.push(`${file}:${i + 1} ...${before.slice(-45)}${match[0]}`)
        }
      })
    }
  }

  check("no marker interrupts a sentence", stray.length === 0, stray.slice(0, 5).join("  |  "))
}

console.log("a citation is written once and pointed at")
{
  const { extractFootnotes } = await import("./lib/markdown.mjs")

  // The definitions come off the body before anything else parses it, so the
  // prose the reader sees never contains them.
  const lifted = extractFootnotes(
    ["Claim one.[^a] Claim two.[^b]", "", "[^a]: Author, *Title* (Press, 2020).", "[^b]: Someone else."].join("\n"),
  )
  check("definitions are lifted out of the body", !lifted.body.includes("[^a]:"), lifted.body)
  check("the reference in the prose stays", lifted.body.includes("Claim one.[^a]"))
  check("every definition is collected", lifted.defs.size === 2, String(lifted.defs.size))
  check("with its text", lifted.defs.get("a") === "Author, *Title* (Press, 2020).", lifted.defs.get("a"))

  // A citation long enough to wrap gets indented under itself, the way any
  // markdown editor will leave it after a reflow.
  const wrapped = extractFootnotes(["Text.[^long]", "", "[^long]: First part,", "    second part."].join("\n"))
  check("an indented line continues the citation above it", wrapped.defs.get("long") === "First part, second part.", wrapped.defs.get("long"))

  const dist = resolve(repoRoot, "dist")
  const page = await readFile(resolve(dist, "evidence/the-royal-touch/index.html"), "utf8")

  const markers = page.match(/<sup class="fn">[\s\S]*?<\/sup>/g) ?? []
  check("the prose carries reference markers", markers.length >= 3, `${markers.length} markers`)

  // An anchor, not a button: with no JavaScript at all the marker still takes
  // the reader to the citation. The card is only ever an improvement on that.
  check("a marker is a link to the citation", markers.every((m) => /href="#fn-[a-z0-9-]+"/.test(m)), markers[0])
  check("and says which number it is", /aria-label="Reference \d+"/.test(markers[0]), markers[0])

  const list = page.match(/<section class="footnotes"[\s\S]*?<\/section>/)?.[0] ?? ""
  check("the citations are listed under the note", list.includes("<ol>"), list.slice(0, 60))
  check("each list item is addressable", /<li id="fn-[a-z0-9-]+">/.test(list), list.slice(0, 200))
  check("the citation keeps its formatting", list.includes("<em>British Numismatic Journal</em>"))
  check("and offers the way back", list.includes('class="fn-back"'))

  // One citation used three times is still one list entry, or the same
  // reference would be numbered 1, 2 and 3 in the same note.
  const repeated = (page.match(/href="#fn-crawfurd-1911"/g) ?? []).length
  const repeatedEntries = (list.match(/id="fn-crawfurd-1911"/g) ?? []).length
  check("a citation used repeatedly is listed once", repeatedEntries === 1 && repeated > 1, `${repeated} refs, ${repeatedEntries} entries`)

  // ...but each of those markers needs its own anchor, or the jump back from
  // the list lands on whichever one the browser happened to see first.
  const refIds = page.match(/id="fnref-[a-z0-9-]+"/g) ?? []
  check("while each marker keeps its own anchor", new Set(refIds).size === refIds.length, refIds.join(" "))

  check("the card the markers open is on the page", page.includes('<div class="footnote-card"'))
  check("with something to copy from", page.includes('class="fn-copy"'))
}

console.log("a reference marker stays out of the prose that gets quoted")
{
  const { htmlToText } = await import("./lib/markdown.mjs")
  // A marker is a bare number with no space around it, so left in it welds
  // itself to the end of a sentence in every excerpt and search result.
  const text = htmlToText('<p>The rite ended in 1732.<sup class="fn"><a class="fn-ref">1</a></sup> Then nothing.</p>')
  check("the number does not survive into the text", !/1732\.\s*1/.test(text), text)
  check("the sentence itself does", text.includes("The rite ended in 1732."), text)

  const search = JSON.parse(
    await readFile(
      resolve(repoRoot, "dist", (await (await import("node:fs/promises")).readdir(resolve(repoRoot, "dist"))).find((f) => /^search-index\.[a-f0-9]+\.json$/.test(f))),
      "utf8",
    ),
  )
  const royal = search.find((n) => n.title === "The Royal Touch")
  check("and no excerpt in the index carries one", royal ? !/\d{4}\.\d/.test(royal.excerpt ?? "") : true, royal?.excerpt ?? "no note")
}

console.log("the citation card can be reached and taken away")
{
  const source = await client("footnotes.js")

  const open = Number(source.match(/const OPEN_DELAY = (\d+)/)?.[1])
  const close = Number(source.match(/const CLOSE_DELAY = (\d+)/)?.[1])
  check("opening waits, the way the note preview does", Number.isFinite(open) && open >= 250, `${open}ms`)
  check("closing waits too", Number.isFinite(close), `${close}ms`)
  // The gap between the marker and the card is a few pixels of nothing. Closing
  // the instant the pointer leaves the marker makes the copy button
  // unreachable, which is the one thing the card exists for.
  check("but not so fast the card cannot be entered", close > 0 && close < open, `${close}ms close vs ${open}ms open`)
  check("and entering the card cancels the close", source.includes('event.target.closest(".footnote-card")'))

  // The card is a hover affordance and nothing else. A click is navigation, so
  // it is never spent opening the card first, and on a touch screen the tap
  // goes straight to the citation at the foot of the note.
  check("clicking a marker never opens the card", !source.includes("event.preventDefault()"))
  check("the click navigates instead", source.includes("flash(document.getElementById(`fn-${ref.dataset.fn}`))"))
  check("and only hovering opens it", source.includes("setTimeout(() => show(ref), OPEN_DELAY)"))

  check("the card reads the citation from the list", source.includes("getElementById(`fn-${ref.dataset.fn}`)"))
  // Refusing the clipboard silently would look exactly like copying worked.
  check("a refused clipboard selects the text instead", source.includes("selectNodeContents"))
  check("escape closes it", source.includes('event.key === "Escape"'))
}

console.log("the tab icon has no plate behind it")
{
  const svg = await readFile(resolve(repoRoot, "site/assets/favicon.svg"), "utf8")
  check("nothing fills the square", !/<rect[^>]*width="32"/.test(svg), svg.match(/<rect[^>]*>/)?.[0] ?? "no rect")
  check("the mark itself is still there", (svg.match(/<circle/g) ?? []).length === 3)
  // With the plate gone the padding it needed goes too, or the mark sits small
  // in a square of nothing.
  check(
    "and it fills the room the plate used to take",
    /scale\(1\.\d+\)/.test(svg),
    svg.match(/transform="[^"]*"/)?.[0] ?? "no transform",
  )
}

console.log("both graph controls take the end of the row above their graph")
{
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const dist = resolve(repoRoot, "dist")
  const read = (p) => readFile(resolve(dist, p), "utf8")

  // Neither control is laid over its graph. The canvas takes drags, and a
  // control sitting on it eats the corner they can start from.
  const rule = sheet.match(/^\.panel-expand \{[^}]*\}/m)?.[0] ?? ""
  check("the control is not pinned over the canvas", !/position: absolute/.test(rule), rule.replace(/\s+/g, " "))
  for (const path of ["evidence/mesha-stele/index.html", "claims/jesus-existed/graph/index.html"]) {
    const html = await read(path)
    check(`${path} keeps the graph card empty`, !/graph-mount[^>]*>\s*<a /.test(html))
  }

  // Both rows push the control to the far end, which is what puts it flush
  // with the right edge of the graph under it.
  for (const name of ["panel-head", "graph-tools"]) {
    const row = sheet.match(new RegExp(`^\\.${name} \\{[^}]*\\}`, "m"))?.[0] ?? ""
    check(`the ${name} row is a flex row`, /display: flex/.test(row), row.replace(/\s+/g, " "))
    check(`and holds the control at its far end`, /justify-content: space-between/.test(row))
  }

  // The rail's row is its heading, the enlarged view's row is its legend, and
  // on both the row is exactly as wide as the graph beneath it.
  const railPanel = (await read("evidence/mesha-stele/index.html")).match(
    /<section class="panel panel-graph">[\s\S]*?<\/section>/,
  )?.[0] ?? ""
  check("the rail hangs it off the heading row", /<div class="panel-head">[\s\S]*?class="panel-expand"/.test(railPanel))
  for (const path of ["claims/jesus-existed/graph/index.html", "graph/index.html", "claims/graph/index.html"]) {
    const html = await read(path)
    const row = html.match(/<div class="graph-tools">[\s\S]*?<\/div>/)?.[0] ?? ""
    check(`${path} hangs it off the legend row`, row.includes("panel-expand graph-collapse"), row.replace(/\s+/g, " ").slice(0, 90))
    // It switches no category, so it is not inside the group that does.
    check(`${path} keeps it out of the legend's own group`, !/<ul class="legend"[^>]*>[\s\S]*?panel-expand[\s\S]*?<\/ul>/.test(row))
  }

  // The spacing under the row belongs to the row now, not to the legend in it.
  const legendRule = sheet.match(/^\.legend \{[^}]*\}/m)?.[0] ?? ""
  const toolsRule = sheet.match(/^\.graph-tools \{[^}]*\}/m)?.[0] ?? ""
  check("the legend carries no margin of its own", /margin: 0;/.test(legendRule), legendRule.replace(/\s+/g, " "))
  check("the row carries it instead", /margin: 0 0 0\.9rem/.test(toolsRule), toolsRule.replace(/\s+/g, " "))
  check(
    "and the phone rule tightens the row, not the legend",
    /body\.is-graph \.graph-tools \{\s*margin-bottom: 0\.6rem;/.test(sheet),
  )

  // The reading column draws a frame and the rail does not, so without this the
  // rail's row would sit 7px above the column's first line.
  const railRule = sheet.match(/^\.sidebar-right \{[^}]*\}/m)?.[0] ?? ""
  const mainRule = sheet.match(/^main \{[^}]*\}/m)?.[0] ?? ""
  const frame = mainRule.match(/border: (\d+)px solid var\(--bg\)/)?.[1]
  const columnTop = mainRule.match(/padding: (\S+)/)?.[1] ?? ""
  check("the reading column draws a frame", frame === "7", String(frame))
  check(
    "and the rail carries its width as padding, so both start level",
    railRule.includes(`padding: calc(${columnTop} + ${frame}px)`),
    railRule.match(/padding: [^;]+;/)?.[0] ?? "no padding",
  )

  // A page that does not scroll has both its edges in view at once, so an
  // uneven top and bottom reads as the page having slipped upwards. The pages
  // that do scroll keep the longer tail, which is scroll room, not a margin.
  for (const [view, name] of [
    ["is-graph", "the graph view"],
    ["is-tags", "the tags view"],
  ]) {
    const fixed = sheet.match(new RegExp(String.raw`^body\.${view} main \{[^}]*\}`, "m"))?.[0] ?? ""
    check(
      `${name} closes the column with the space it opens with`,
      fixed.match(/padding-bottom: (\S+);/)?.[1] === columnTop,
      `${fixed.match(/padding-bottom: [^;]+/)?.[0] ?? "no padding-bottom"} against ${columnTop} on top`,
    )
  }
}

// A small vault and everything the chat Worker reaches from it, with no service behind any of it: the site, Workers AI, the
// store and Gemini are stand-ins that keep what they were asked. The stand-in for the embedding model counts words, and
// knows some words as one, so that near texts get near vectors as from a real one.
const SAME = { gott: "god", hölle: "hell", inferno: "hell", ewige: "eternal", strafe: "punishment", endless: "eternal", torment: "punishment" }
const embedding = (text) => {
  const v = new Array(1024).fill(0.001)
  for (const word of text.replace(/^Instruct:[\s\S]*?\nQuery:/, "").toLowerCase().split(/[^\p{L}\p{N}]+/u)) {
    if (word.length > 3) v[wordKey(SAME[word] ?? word) % 256] += 1
  }
  return v
}

const NOTES = {
  "Hell Is Fair": ["Arguments For", "Eternal punishment fits a crime against an infinite God. See [[Anselm]].[^a]\n\n# Limits\n- It needs guilt without end.\n\n[^a]: Anselm, [\"Why God Became Man\"](https://example.org/cur_(deus)), *Opera* 2, *69–*70."],
  "Hell Is Unjust": ["Arguments Against", "Finite sins do not earn eternal punishment. See [[Hell Is Fair]].[^a][^b]\n\n[^b]: Second, <https://example.org/second>.\n[^a]: First, *A Book* (1999)."],
  "Tel Dan Stele": ["Evidence", "An Aramaic inscription that names the house of David.[^a]\n\n[^a]: Biran and Naveh, *IEJ* 43 (1993)."],
  "Jesus Existed": ["Claims", "Josephus and Tacitus mention him. See [[Tacitus]].[^a]\n\n[^a]: Tacitus, *Annals* 15.44."],
  Tacitus: ["People", "A Roman historian who wrote the Annals.[^a]\n\n[^a]: *Britannica*, \"Tacitus\"."],
  Anselm: ["People", "A monk of Bec and archbishop of Canterbury.[^a]\n\n[^a]: Southern, *Saint Anselm*."],
  "Quiet Note": ["Glossary", "A term about liturgical silence that names no source."],
  "Moral Law": ["Arguments For", "Duties need a lawgiver.[^a]\n\n[^a]: Lewis, *Mere Christianity*."],
}
// "marker" words that stand in no note, so that they show up if a written question ever reaches a prompt.
const WRITTEN = {
  "Hell Is Fair": { questions: ["how can the inferno be zzqfair"], objections: ["zzobjection burning forever is cruel"], plain: "zzplain why endless torment may be right" },
  "Tel Dan Stele": { questions: ["was king david real zzqdavid"], objections: ["david is a legend"], plain: "zzplain a stone with a name" },
}

async function smallVault(change = {}, written = WRITTEN) {
  const { linkNotes } = await import("./lib/notes.mjs")
  const { chatIndex } = await import("./lib/chat-index.mjs")
  const notes = Object.entries({ ...NOTES, ...change })
    .filter(([, entry]) => entry)
    .map(([title, [dir, body]]) => ({
      title,
      url: `${slugify(dir)}/${slugify(title)}`,
      section: SECTIONS.find((s) => s.dir === dir),
      body: `# Description\n${body}`,
      frontmatter: {},
      status: title === "Moral Law" ? "drafted" : "sourced",
      tags: [],
    }))
  linkNotes(notes, { rootPrefix: "", warn: () => {} })
  return { notes, files: chatIndex(notes, new Map(Object.entries(written))) }
}

const memoryStore = () => {
  const kept = new Map()
  return {
    kept,
    puts: 0,
    async get(key) {
      return kept.get(key)?.value ?? null
    },
    async getWithMetadata(key) {
      return { value: null, metadata: kept.get(key)?.metadata ?? null }
    },
    async put(key, value, { metadata } = {}) {
      this.puts++
      kept.set(key, { value: value.buffer ?? value, metadata })
    },
  }
}

let worlds = 0
// One Worker with its surroundings. `answers` is what Gemini says, one entry for each call. `rewrite` maps the reader's
// message to what the small model makes of it.
async function chatWorld({ files, answers = ["The vault says so in [[Hell Is Fair]]."], rewrite = {}, ready = true } = {}) {
  const site = { ...(files ?? (await smallVault()).files) }
  const { default: worker } = await import(`../worker/index.js?world=${++worlds}`)
  const world = { site, asked: [], embedded: [], rewritten: [], answers: [...answers], rewrite, down: {}, chunk: 7, logs: [] }
  world.env = {
    SITE_URL: "https://site.test/Theology/",
    ALLOWED_ORIGIN: "https://site.test",
    PROVIDER: "gemini",
    MODEL: "test",
    THINKING_LEVEL: "low",
    GEMINI_API_KEY: "none",
    REWRITE_MODEL: "small",
    EMBED_MODEL: "vectors",
    VECTORS: memoryStore(),
    AI: {
      async run(model, input) {
        if (world.down[model]) return world.down[model](input)
        if (model === "vectors") {
          world.embedded.push(...input.text)
          return { data: input.text.map(embedding) }
        }
        world.rewritten.push(input)
        const message = input.messages.at(-1).content.split("Message: ").at(-1)
        const made = world.rewrite[message] ?? { question: `${message} zzrewritten`, queries: [message], answer: `${message} zzexpected`, sources: false }
        return { response: typeof made === "string" ? made : JSON.stringify(made) }
      },
    },
  }
  world.fetch = async (url, init) => {
    const { host, pathname } = new URL(url)
    if (host === "site.test") {
      if (world.down.site) return new Response("gone", { status: 404 })
      const file = { "/Theology/chat-index.bin": "index", "/Theology/chat-passages.bin": "passages", "/Theology/chat-version.json": "version" }[pathname]
      return new Response(world.site[file])
    }
    if (host !== "generativelanguage.googleapis.com") throw new Error(`a test reached for ${url}`)
    const body = JSON.parse(init.body)
    world.asked.push({ system: body.systemInstruction.parts[0].text, turns: body.contents.map((c) => c.parts[0].text) })
    const said = world.answers.length > 1 ? world.answers.shift() : world.answers[0]
    if (typeof said === "number") return new Response("no", { status: said })
    const parts = said.match(new RegExp(`[\\s\\S]{1,${world.chunk}}`, "g")) ?? []
    return new Response(parts.map((text) => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] })}\n\n`).join(""))
  }
  const inside = async (f) => {
    const [fetch, log] = [globalThis.fetch, console.log]
    globalThis.fetch = world.fetch
    console.log = (line) => world.logs.push((world.log = line))
    try {
      return await f()
    } finally {
      globalThis.fetch = fetch
      console.log = log
    }
  }
  world.tick = () => inside(() => worker.scheduled({}, world.env))
  world.ask = (question, more = {}) =>
    inside(async () => {
      const headers = { origin: "https://site.test", "cf-connecting-ip": `test-${Math.random()}` }
      const response = await worker.fetch(new Request("https://chat.test/", { method: "POST", headers, body: JSON.stringify({ question, ...more }) }), world.env)
      return { status: response.status, text: await response.text() }
    })
  world.status = () => inside(async () => (await worker.fetch(new Request("https://chat.test/status"), world.env)).json())
  world.prompt = () => `${world.asked.at(-1)?.system}\n${world.asked.at(-1)?.turns.join("\n")}`
  world.sent = () => [...world.asked.at(-1).system.matchAll(/^### (.+)$/gm)].map((m) => m[1])
  if (ready) for (let i = 0; i < 4; i++) await world.tick()
  world.embedded.length = 0
  return world
}
const unpackCount = (passages) => {
  const { key } = unpack(passages.buffer)
  return { want: new Set(Array.from({ length: key.length / 2 }, (_, row) => `${key[2 * row]} ${key[2 * row + 1]}`)).size }
}
const after = (text) => ({ history: [{ role: "user", text: "is hell fair" }, { role: "assistant", text }] })
// Timers a hundred times as fast, for the steps that give up on a service that stalls.
const hurried = async (f) => {
  const real = globalThis.setTimeout
  globalThis.setTimeout = (g, ms, ...rest) => real(g, ms / 100, ...rest)
  try {
    return await f()
  } finally {
    globalThis.setTimeout = real
  }
}
const stall = () => new Promise(() => {})
const broken = () => {
  throw new Error("service down")
}

console.log("the chat finds the notes that fit and sends those alone")
{
  const w = await chatWorld({ rewrite: { "is eternal punishment fair": { question: "Is hell fair?", queries: ["eternal punishment infinite God"], answer: "zzexpected An infinite God." } } })
  const reply = await w.ask("is eternal punishment fair")
  check("a first message is answered", reply.status === 200 && reply.text === "The vault says so in [Hell Is Fair](arguments-for/hell-is-fair).", reply.text)
  check("from the notes on it", w.sent().slice(0, 2).sort().join() === "Hell Is Fair,Hell Is Unjust", w.sent().join(", "))
  check("five notes, not the vault", w.sent().length === 5)
  check("the reader's own words reach the model", w.asked[0].turns.at(-1).startsWith("is eternal punishment fair"))
  check("what the small model wrote does not", !/zz|Is hell fair\?/.test(w.prompt()))
  check("the source lists stay out", !/69|A Book|example\.org/.test(w.prompt()), w.prompt().match(/.*(?:69|A Book|example\.org).*/)?.[0])
  check("a linked note is offered by its title", /^- (?:Anselm|Tacitus) \| People$/m.test(w.prompt()) || w.sent().includes("Anselm"))
  check("no note stands there twice", new Set(w.sent()).size === 5 && w.sent().every((t) => !w.prompt().includes(`\n- ${t} |`)))
  check("one request, and the log says so", w.asked.length === 1 && JSON.parse(w.log).requests === 1 && JSON.parse(w.log).search === "rewritten, vectors", w.log)

  const german = await chatWorld({ rewrite: { "ist die ewige strafe gerecht": { question: "Is eternal punishment just?", queries: ["eternal punishment"], answer: "Eternal punishment." } } })
  await german.ask("ist die ewige strafe gerecht")
  check("a German question finds the English note", german.sent()[0].startsWith("Hell Is"), german.sent().join(", "))
  german.down.small = broken
  await german.ask("ist die ewige strafe gerecht")
  check("and by its vector alone when the rewrite is down", german.sent()[0].startsWith("Hell Is"), german.sent().join(", "))

  const typos = await chatWorld({ rewrite: { "tel dna steele inscripton": { question: "What is the Tel Dan Stele?", queries: ["Tel Dan Stele"], answer: "An Aramaic inscription." } } })
  await typos.ask("tel dna steele inscripton")
  check("typos are mended by the rewrite", typos.sent()[0] === "Tel Dan Stele", typos.sent().join(", "))

  const written = await chatWorld()
  written.down.vectors = written.down.small = broken
  await written.ask("was king david real")
  check("a written question finds its note", written.sent()[0] === "Tel Dan Stele", written.sent().join(", "))

  const more = await chatWorld()
  const thread = after("See [Tel Dan Stele](evidence/tel-dan-stele), an inscription that names the house of David.")
  await more.ask("tell me more", thread)
  check("a follow-up is searched with the answer before it", more.sent()[0] === "Tel Dan Stele", more.sent().join(", "))
  check("the small model sees that answer too", /ANSWER: See \[Tel Dan Stele\]/.test(more.rewritten[0].messages[1].content))
  more.down.small = more.down.vectors = broken
  await more.ask("tell me more", thread)
  check("and it works by words alone", more.sent()[0] === "Tel Dan Stele", more.sent().join(", "))

  const page = await chatWorld()
  await page.ask("what does this argue", { pageUrl: "arguments-for/moral-law" })
  check("the note you are reading comes first", page.sent()[0] === "Moral Law" && page.sent().filter((t) => t === "Moral Law").length === 1, page.sent().join(", "))
  check("the model is told which it is", /currently on the note "Moral Law"/.test(page.asked[0].turns.at(-1)))
  check("and that it is a draft", /### Moral Law\n\(Arguments For, drafted\)/.test(page.prompt()))
  await page.ask("what does this argue", { pageUrl: "no/such-note" })
  check("an unknown page is no obstacle", page.asked.length === 2 && !/currently on/.test(page.prompt()))

  const talk = await chatWorld({ answers: ["I find and explain notes in this vault."] })
  check("small talk gets an answer", (await talk.ask("hi there")).text === "I find and explain notes in this vault.")
  talk.down.small = talk.down.vectors = broken
  check("also when nothing in it can be searched", (await talk.ask("hi :)")).status === 200 && talk.sent().length === 0)
  check("a message that fits no note sends none by words alone", (await talk.ask("zzzqqq wobble frobnicate")).status === 200 && /None\. Nothing in the vault shares a word/.test(talk.prompt()))
}

console.log("a step that fails is left behind, and the chat still answers")
{
  const cases = {
    "the rewrite fails": [{ small: broken }, "as written, vectors"],
    "the rewrite stalls": [{ small: stall }, "as written, vectors"],
    "the rewrite is no JSON": [{ small: () => ({ response: "Sure! Here you go" }) }, "as written, vectors"],
    "the rewrite lacks a part": [{ small: () => ({ response: '{"question": "x"}' }) }, "as written, vectors"],
    "the rewrite is empty": [{ small: () => null }, "as written, vectors"],
    "the vector of the message fails": [{ vectors: broken }, "rewritten, words"],
    "the vector of the message stalls": [{ vectors: stall }, "rewritten, words"],
    "a vector is missing in the reply": [{ vectors: () => ({ data: [] }) }, "rewritten, words"],
    "both fail": [{ vectors: broken, small: broken }, "as written, words"],
  }
  for (const [name, [down, how]] of Object.entries(cases)) {
    const w = await chatWorld()
    Object.assign(w.down, down)
    const reply = await hurried(() => w.ask("is hell unjust, a finite sin and eternal punishment"))
    check(`${name}: ${how}`, reply.status === 200 && w.sent()[0].startsWith("Hell Is") && JSON.parse(w.log).search === how, `${reply.status} ${w.log}`)
  }
  const stores = {
    "the store is empty": async () => null,
    "the store fails": broken,
    "the store stalls": stall,
    "the store holds rubbish": async () => new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]).buffer,
  }
  for (const [name, get] of Object.entries(stores)) {
    const w = await chatWorld()
    w.env.VECTORS.get = get
    const reply = await hurried(() => w.ask("is hell unjust, a finite sin and eternal punishment"))
    check(`${name}: rewritten, words`, reply.status === 200 && w.sent()[0].startsWith("Hell Is") && JSON.parse(w.log).search === "rewritten, words", w.log)
  }
  const other = await chatWorld()
  other.env.EMBED_MODEL = "another"
  other.down.another = ({ text }) => ({ data: text.map(embedding) })
  await other.ask("eternal punishment")
  check("vectors of another model are not compared", JSON.parse(other.log).search === "rewritten, words", other.log)

  const busy = await chatWorld({ answers: [429] })
  check("a refusal of the model is a status and a sentence", JSON.stringify(await busy.ask("hell")) === JSON.stringify({ status: 502, text: JSON.stringify({ error: TOO_BUSY }) }))
  const silent = await chatWorld({ answers: [""] })
  check("an empty answer is one too", (await silent.ask("hell")).text === JSON.stringify({ error: NO_ANSWER }))
}

console.log("the vault can be newer than the vectors, and the site can be away")
{
  const w = await chatWorld({ ready: false })
  await w.ask("eternal punishment")
  check("before the first vectors the words rank", w.sent()[0].startsWith("Hell Is") && JSON.parse(w.log).search === "rewritten, words", w.log)
  check("the status says that there are none", JSON.stringify(await w.status()) === '{"have":0,"want":null}')
  await w.tick()
  const { want } = unpackCount(w.site.passages)
  check("one run of the timer makes them", want <= 32 && w.embedded.length === want, `${w.embedded.length} of ${want}`)
  for (let i = 0; i < 4; i++) await w.tick()
  const state = await w.status()
  check("and the status that all are made", state.have === want && state.want === want, JSON.stringify(state))
  check("each text once, without the task of a message", new Set(w.embedded.filter((t) => !t.startsWith("Instruct:"))).size === want)

  w.embedded.length = 0
  const puts = w.env.VECTORS.puts
  await w.tick()
  check("a run with nothing to do asks and writes nothing", w.embedded.length === 0 && w.env.VECTORS.puts === puts)

  // A note changed, a note new, a note renamed, a note gone.
  const next = await smallVault({
    "Tel Dan Stele": ["Evidence", "An Aramaic inscription that names the house of David. It was found in 1993.[^a]\n\n[^a]: Biran."],
    "Mesha Stele": ["Evidence", "A Moabite stone of king Mesha."],
    "Moral Law": null,
    "The Moral Law": NOTES["Moral Law"],
    "Quiet Note": null,
  })
  const newer = await chatWorld({ files: next.files, ready: false })
  newer.env.VECTORS = w.env.VECTORS
  await newer.ask("tell me about the Moabite stone of Mesha")
  check("a new note is found by its words before it has a vector", newer.sent()[0] === "Mesha Stele" && JSON.parse(newer.log).search.endsWith("words") === false, `${newer.sent()} ${newer.log}`)
  newer.embedded.length = 0
  await newer.tick()
  check("then only what changed is made", newer.embedded.length === 3 && newer.embedded.every((t) => /^(Tel Dan Stele|Mesha Stele|The Moral Law)\. /.test(t)), newer.embedded.join(" / "))
  const all = await newer.status()
  check("and what is gone is dropped", all.have === all.want && all.want === unpackCount(next.files.passages).want, JSON.stringify(all))

  // The service refuses in the middle.
  const half = await chatWorld({ ready: false })
  half.down.vectors = broken
  await half.tick()
  check("a run that fails writes nothing", !half.env.VECTORS.kept.has("vectors") && /service down/.test(half.logs.join()), half.logs.join())
  half.down = {}
  await half.tick()
  check("and the next goes on", (await half.status()).have > 0)

  // A cache on the way hands out the old list beside the new version.
  const skew = await chatWorld()
  skew.site.version = next.files.version
  await skew.tick()
  check("an old list under a new version is left alone", skew.embedded.length === 0)

  const away = await chatWorld()
  away.down.site = true
  check("without the site, the copy in the store serves", (await away.ask("eternal punishment")).status === 200 && away.sent()[0].startsWith("Hell Is"))
  const lost = await chatWorld({ ready: false })
  lost.down.site = true
  const reply = await lost.ask("eternal punishment")
  check("without either, the reader gets a sentence", reply.status === 502 && /Could not read the vault/.test(reply.text), reply.text)

  const form = await chatWorld()
  form.site.index = pack({ ...unpack(form.site.index.buffer).header, form: 999, arrays: undefined }, {})
  check("an index of a form it cannot read is passed over for the copy", (await form.ask("eternal punishment")).status === 200)
}

console.log("the model may open two notes, and the reader never sees it ask")
{
  for (const chunk of [1, 2, 3, 5, 9, 200]) {
    const w = await chatWorld({ answers: ["OPEN: [[Anselm]] [[Tacitus]]", "Anselm says so, see [[Anselm]]."] })
    w.chunk = chunk
    // With this few notes all but three are sent, so the two are asked for whatever the list holds.
    const reply = await w.ask("david inscription")
    check(`in pieces of ${chunk}: the answer comes from the second call`, reply.text === "Anselm says so, see [Anselm](people/anselm).", reply.text)
    check("which holds the opened notes", w.asked.length === 2 && ["Anselm", "Tacitus"].every((t) => w.sent().filter((s) => s === t).length === 1), w.sent().join(", "))
    check("and says that there is no more", /cannot open more: answer now/.test(w.prompt()) && !/You work in two steps/.test(w.prompt()))
  }
  const count = await chatWorld({ answers: ["**OPEN:** [[tacitus]]", "Yes."] })
  await count.ask("david inscription")
  check("two requests are counted", JSON.parse(count.log).requests === 2, count.log)

  const invented = await chatWorld({ answers: ["OPEN: [[A Note That Nobody Wrote]]", "The vault does not have a note on that yet."] })
  check("a title that is no note opens none", /does not have/.test((await invented.ask("hell")).text) && /None: what you named is not a note/.test(invented.prompt()))

  const late = await chatWorld({ answers: ["Let me look.\n\nOPEN: [[Tacitus]]", "Tacitus wrote the Annals."] })
  check("a request after some words is caught too", (await late.ask("hell")).text === "Let me look.\n\nTacitus wrote the Annals.")

  const again = await chatWorld({ answers: ["OPEN: [[Tacitus]]", "OPEN: [[Anselm]]"] })
  const reply = await again.ask("hell")
  check("a second request is not granted", again.asked.length === 2 && reply.text === JSON.stringify({ error: NO_ANSWER }), reply.text)

  const plain = "An open question: is it so?\n- Open to all\nOpen: never mind"
  const pieces = async function* (size) {
    for (let i = 0; i < plain.length; i += size) yield plain.slice(i, i + size)
  }
  const through = []
  for (const size of [1, 4, 100]) {
    let out = ""
    const it = watchForOpen(pieces(size))
    let step
    while (!(step = await it.next()).done) out += step.value
    through.push(`${out}|${step.value}`)
  }
  check("words that only look like it pass", new Set(through).size === 1 && through[0] === "An open question: is it so?\n- Open to all\n| never mind", through[0])
}

console.log("a reader who asks for the sources gets them from the notes, not from a model")
{
  const w = await chatWorld()
  const answered = after("Anselm defends it in [Hell Is Fair](arguments-for/hell-is-fair), and [Hell Is Unjust](arguments-against/hell-is-unjust) denies it.")
  const reply = await w.ask("Sources?", answered)
  check(
    "the lists of the notes the answer named, in its order and word for word",
    reply.text ===
      "Sources of [Hell Is Fair](arguments-for/hell-is-fair):\n\n" +
        '1. Anselm, ["Why God Became Man"](https://example.org/cur_%28deus%29), *Opera* 2, \\*69–\\*70.\n\n' +
        "Sources of [Hell Is Unjust](arguments-against/hell-is-unjust):\n\n" +
        "1. First, *A Book* (1999).\n2. Second, [https://example.org/second](https://example.org/second).",
    reply.text,
  )
  check("no model was asked and nothing was searched", w.asked.length + w.rewritten.length + w.embedded.length === 0)
  const html = render(reply.text, "../")
  check("the page links each source", html.includes('<a href="https://example.org/cur_%28deus%29" target="_blank" rel="noopener noreferrer">&quot;Why God Became Man&quot;</a>'), html)
  check("and shows a star as a star", html.includes("&#42;69–&#42;70"), html)

  const thread = [...answered.history, { role: "user", text: "Sources?" }, { role: "assistant", text: reply.text }]
  check("asked twice, it gives the same", (await w.ask("the sources please", { history: thread })).text === reply.text)
  await w.ask("and who was Anselm", { history: thread })
  check("the lists are not sent to the model afterwards", w.asked.at(-1).turns.length === 3 && !/Why God Became Man/.test(w.prompt()) && !/Sources\?/.test(w.asked.at(-1).turns.join()))

  check("as a first message it says what to do", /no answer yet/.test((await w.ask("sources?")).text))
  check("on a page it gives those of the page", (await w.ask("sources?", { pageUrl: "people/anselm" })).text === "Sources of [Anselm](people/anselm):\n\n1. Southern, *Saint Anselm*.")
  check("and so it does for \"this page\" after an answer", /^Sources of \[Anselm\]/.test((await w.ask("sources of this page", { ...answered, pageUrl: "people/anselm" })).text))
  check("after an answer that named no note it says so", /named no note/.test((await w.ask("sources?", after("The vault does not have a note on that yet."))).text))
  check("a note without sources says so", (await w.ask("sources?", after("See [Quiet Note](glossary/quiet-note)."))).text === "[Quiet Note](glossary/quiet-note) lists no sources.")
  check("in German for a German request", /^Quellen von \[Hell Is Fair\]/.test((await w.ask("Kannst du mir die Quellen nennen?", answered)).text))
  check("a link that is no note is passed over", /named no note/.test((await w.ask("sources?", after("See [x](claims/no-such-note)."))).text))

  // The ways that the words do not cover are told by the small model.
  const small = await chatWorld({ rewrite: { "says who?": { question: "", queries: [], answer: "", sources: true }, "wo kann ich das nachlesen": { question: "", queries: [], answer: "", sources: true } } })
  check("the small model tells the rest", /^Sources of \[Hell Is Fair\]/.test((await small.ask("says who?", answered)).text) && small.asked.length === 0)
  const first = await chatWorld({ rewrite: { "who was Tacitus": { question: "Who was Tacitus?", queries: [], answer: "", sources: true } } })
  await first.ask("who was Tacitus")
  check("but not of a first message, which it can only have mistaken", first.asked.length === 1 && first.sent()[0] === "Tacitus", first.sent().join())
  const about = await chatWorld({ rewrite: { "who wrote about Tacitus there": { question: "Who wrote about Tacitus?", queries: ["Tacitus"], answer: "Someone.", sources: true } } })
  await about.ask("who wrote about Tacitus there", after("See [Jesus Existed](claims/jesus-existed), which names Tacitus."))
  check("nor of one that names something out of the answer", about.asked.length === 1, about.sent().join())
  check("and in German", /^Quellen von/.test((await small.ask("wo kann ich das nachlesen", answered)).text))

  const { plain, others } = JSON.parse(await readFile(resolve(repoRoot, "search-lab", "data", "source-requests.json"), "utf8"))
  const missed = plain.filter((m) => !asksForSources(m))
  check(`${plain.length} plain requests are known by their words`, plain.length >= 20 && missed.length === 0, missed.join(" / "))
  const taken = others.filter((m) => asksForSources(m))
  check(`${others.length} questions with such words are not`, others.length >= 20 && taken.length === 0, taken.join(" / "))
  for (const m of plain.slice(0, 20)) {
    const got = (await w.ask(m, answered)).text
    if (!got.includes("1. First, *A Book* (1999).\n2. Second,") || !got.includes("\\*69–\\*70.")) check(`"${m}" lists the right sources`, false, got)
  }
  const before = w.asked.length
  for (const m of others.slice(0, 20)) await w.ask(m, answered)
  check("each of 20 requests gave the right lists, and each of 20 other messages went to the model", w.asked.length === before + 20 && w.asked.length === 21, `${w.asked.length}`)
}

console.log("every source of the vault reads in the chat as on its page")
{
  const { readVault } = await import("./lib/content.mjs")
  const { linkNotes } = await import("./lib/notes.mjs")
  const { sourceForChat } = await import("./lib/chat-index.mjs")
  const { notes } = await readVault(resolve(repoRoot, "Theology"), () => {})
  linkNotes(notes, { rootPrefix: "", warn: () => {} })
  const words = (html) => htmlToText(html.replace(/&#42;/g, "*")).replace(/\s+/g, "")
  const plainUrl = (url) => decodeURI(url.replace(/&amp;/g, "&")).replace(/%28/g, "(").replace(/%29/g, ")")
  const links = (html) => [...html.matchAll(/<a href="([^"]*)"/g)].map((m) => plainUrl(m[1])).join(" ")
  const all = notes.flatMap((n) => n.footnotes.map((f) => ({ title: n.title, html: f.html, chat: render(sourceForChat(f.html)) })))
  const wrong = all.filter((s) => words(s.html) !== words(s.chat))
  check(`${all.length} sources, word for word`, all.length > 0 && wrong.length === 0, wrong.slice(0, 3).map((s) => `${s.title}: ${s.chat}`).join("\n"))
  const unlinked = all.filter((s) => links(s.html) !== links(s.chat))
  check("with the same links", unlinked.length === 0, unlinked.slice(0, 3).map((s) => `${s.title}: ${links(s.html)} / ${links(s.chat)}`).join("\n"))
}

console.log("what is sent does not grow with the vault")
{
  const { chatIndex } = await import("./lib/chat-index.mjs")
  const { readVault } = await import("./lib/content.mjs")
  const { linkNotes } = await import("./lib/notes.mjs")
  const { readQuestions } = await import("./lib/questions.mjs")
  const { notes } = await readVault(resolve(repoRoot, "Theology"), () => {})
  linkNotes(notes, { rootPrefix: "", warn: () => {} })
  const written = await readQuestions(resolve(repoRoot, "Questions"), notes)
  // The same vault twice, the second time under other names, with a question to every fifth note.
  const twice = [...notes, ...notes.map((n) => ({ ...n, title: `${n.title} II`, url: `${n.url}-ii` }))]
  const asked = [...written.values()].filter((_, i) => i % 5 === 0).map((w) => w.questions[0])
  const size = (index) => {
    const lengths = asked.map((question) => {
      const p = buildPrompt(index, { question, ranking: rank(index, { texts: [question] }) })
      return p.system.length + p.context.length + p.question.length + p.after.length
    })
    return lengths.reduce((a, b) => a + b) / lengths.length
  }
  const one = openIndex(chatIndex(notes, written).index.buffer)
  const [now, doubled] = [size(one), size(openIndex(chatIndex(twice, written).index.buffer))]
  check("the prompt at twice the notes is no longer", doubled <= now, `${Math.round(now)} against ${Math.round(doubled)} characters`)
  check("the published index is this one", (await readFile(resolve(repoRoot, "dist", "chat-version.json"), "utf8")) === chatIndex(notes, written).version)

  // The questions are for finding alone. One of them quotes a sentence of its note, and there it may stand.
  const leaked = asked.flatMap((question) => {
    const p = buildPrompt(one, { question, ranking: rank(one, { texts: [question] }) })
    const sent = p.sent.map((i) => written.get(one.notes[i].title)).filter(Boolean)
    return sent.flatMap((w) => [...w.questions, ...w.objections, w.plain]).filter((q) => q.length > 25 && `${p.system}${p.context}${p.after}`.includes(q) && !p.sent.some((i) => one.textOf(i).includes(q)))
  })
  check("no written question is in a prompt", leaked.length === 0, leaked[0])
}

console.log("the rules that keep the chat honest are in the prompt")
{
  const index = openIndex((await smallVault()).files.index.buffer)
  const { system, after: last, context } = buildPrompt(index, { question: "who wrote hebrews", ranking: [0, 1, 2, 3, 4] })
  check("it may not answer beyond the notes", /does not have a note on that yet/.test(system))
  check("it writes bracketed titles, not urls", /double square brackets/.test(system) && !/arguments-for\//.test(context))
  check("it owns up to notes it has not read", /have not read it here/.test(system))
  check("it takes no side", /Do not take a side/.test(system))
  check("it flags unverified notes", /stub or drafted/.test(system))
  check("it knows what stale means", /marked sourced-stale were checked under an earlier version/.test(system))
  check("the offer to open a note is the last thing it reads", /OPEN: \[\[exact title\]\]/.test(last) && !/OPEN:/.test(system))
}

console.log("the browser cannot feed the Worker more than it should")
{
  const long = "x".repeat(1900)
  const history = [1, 2, 3, 4, 5].map((n) => ({ role: n % 2 ? "user" : "assistant", text: `${n}${long}` }))
  const { history: kept } = readRequest({ question: "and", history })
  check("a long conversation loses its oldest turns, not its newest", kept.length === 3 && kept.at(-1).text.startsWith("5"), kept.map((m) => m.text[0]).join())
  const [turn] = readRequest({ question: "and", history: [{ role: "assistant", text: `${"y".repeat(2500)} [A](claims/a)` }] }).history
  check("a note named late in a long answer still counts", turn.links.join() === "claims/a" && turn.text.length === 2000)
}

console.log("words meet in the same form in the notes and in a message")
{
  const pairs = { miracles: "miracl", generously: "generous", dying: "die", skis: "ski", hopping: "hop", agreed: "agre", happily: "happili", possibly: "possibl", internationally: "internat", "2nd": "2nd" }
  const wrong = Object.entries(pairs).filter(([word, cut]) => stem(word) !== cut)
  check("endings are cut as in the lab", wrong.length === 0, wrong.map(([w]) => `${w}: ${stem(w)}`).join(", "))
  check("umlauts and apostrophes hold a word together", words("Jesus' Hölle isn't God’s").join() === "jesus,hölle,god", words("Jesus' Hölle isn't God’s").join())
  const file = pack({ a: 1 }, { x: Uint16Array.of(1, 2, 3), y: Float32Array.of(0.5), z: new Uint8Array(0) })
  const back = unpack(file.buffer)
  check("a file reads back as it was written", back.header.a === 1 && [...back.x].join() === "1,2,3" && back.y[0] === 0.5 && back.z.length === 0)
}

console.log("written questions are kept in step with the notes")
{
  const { compare, faultOf, fileOf } = await import("./lib/questions.mjs")
  const { textHash } = await import("./lib/chat-index.mjs")
  const { notes } = await smallVault()
  const entry = (n, more = {}) => ({ entry: { text: textHash(n), questions: ["q"], objections: [], plain: "p", ...more }, fault: null })
  const [a, b, c, d] = notes
  const files = new Map([
    [fileOf(a), entry(a)],
    [fileOf(b), entry(b, { text: "old" })],
    [fileOf(c), { entry: null, fault: faultOf(null) }],
    [fileOf({ ...d, title: "Gone" }), entry(d)],
  ])
  const state = compare(notes, files)
  check("an old one, a broken one and one without a note are told apart", state.old.join() === [b].join() && state.broken[0] === c && state.left.length === 1 && state.missing.length === notes.length - 3)
  const same = (await smallVault({ [a.title]: [a.section.dir, `${NOTES[a.title][1]} And a second edition.`] })).notes.find((n) => n.title === a.title)
  check("a change in a source does not make them old", textHash(same) === textHash(a))
  const changed = (await smallVault({ [a.title]: [a.section.dir, `More. ${NOTES[a.title][1]}`] })).notes.find((n) => n.title === a.title)
  check("a change in the text does", textHash(changed) !== textHash(a))
}

console.log("a bracketed title becomes a link, and only a real one")
{
  const corpus = JSON.parse(await readFile(resolve(repoRoot, "dist", "chat-corpus.json"), "utf8"))
  const notes = corpus.notes
  const real = notes[0]

  check(
    "a real title resolves to its url",
    resolveLinks(`See [[${real.title}]].`, notes) === `See [${real.title}](${real.url}).`,
  )
  // The model never sees a url now, so it cannot invent one. A title it made up
  // must not become a link to somewhere that does not exist.
  check("an invented title stays plain text", resolveLinks("See [[No Such Note]].", notes) === "See No Such Note.")
  check("case and stray spaces still resolve", resolveLinks(`[[ ${real.title.toUpperCase()} ]]`, notes).includes(real.url))

  // If it writes a markdown link anyway, the url can only have been guessed,
  // and a guessed slug that looks plausible is a broken link the page would
  // render without complaint. Flattened to words before titles are resolved.
  check(
    "a url the model invented is stripped, not linked",
    resolveLinks("See [Jesus Existed](claims/wrong-slug).", notes) === "See Jesus Existed.",
  )
  check(
    "and stripping does not damage the links we just made",
    resolveLinks(`[[${real.title}]]`, notes) === `[${real.title}](${real.url})`,
  )

  // A [[Title]] arrives split across stream chunks, so the half-written bracket
  // has to be held back or the reader watches "[[Jesus Exi" appear and vanish.
  check("an unclosed bracket is held back", JSON.stringify(splitAtOpenLink("see [[Jesus Exi")) === '["see ","[[Jesus Exi"]')
  check("a closed one flows straight through", splitAtOpenLink("see [[A]] ok")[1] === "")
  check("two closed ones in a row also flow", splitAtOpenLink("[[A]] and [[B]] done")[1] === "")
  check("a lone trailing bracket is held too", splitAtOpenLink("trailing [")[1] === "[")
  // A half written markdown link matters as much: the page rebuilds its markup
  // from the whole answer each chunk, so the two halves would meet there.
  check("half a markdown link is held", splitAtOpenLink("see [Jesus](claims/je")[1] === "[Jesus](claims/je")
  check("a whole one is not", splitAtOpenLink("see [Jesus](claims/x) ok")[1] === "")
  // A bracket that never closes must not stall the stream forever.
  check("but holding gives up eventually", splitAtOpenLink(`[[${"x".repeat(600)}`)[1] === "")

  // The property that actually matters: however the network happens to slice
  // the answer, the reader must end up with exactly what resolving it in one
  // go would have given. Tested at chunk sizes down to a single character.
  const answer = `That is [[${real.title}]] and [[Nope]]. Ignore [x](claims/bad).`
  const whole = resolveLinks(answer, notes)
  const mismatched = [1, 2, 3, 5, 7, 13, 50].filter((size) => {
    let held = ""
    let out = ""
    for (let i = 0; i < answer.length; i += size) {
      const [ready, rest] = splitAtOpenLink(held + answer.slice(i, i + size))
      held = rest
      if (ready) out += resolveLinks(ready, notes)
    }
    return out + (held ? resolveLinks(held, notes) : "") !== whole
  })
  check("streaming in any chunk size gives the same answer", mismatched.length === 0, `broke at ${mismatched}`)
}

console.log("the chat never turns model output into markup of its own")
{
  check("a note link becomes a real link", render("[A](claims/x)", "../") === '<p><a href="../claims/x/">A</a></p>')
  check(
    "a javascript url stays plain text",
    !render("[click](javascript:alert(1))").includes("<a"),
    render("[click](javascript:alert(1))"),
  )
  check(
    "a data url stays plain text",
    !render("[click](data:text/html,<script>)").includes("<a"),
  )
  check("raw html is escaped", render("<img src=x onerror=alert(1)>").includes("&lt;img"))
  // The source lists that the Worker copies out of the notes hold such links. The model's own never get here: the Worker
  // turns them into words, see "a url the model invented is stripped" above.
  check("a web address becomes a link that opens beside the page", render("[out](https://example.com)") === '<p><a href="https://example.com" target="_blank" rel="noopener noreferrer">out</a></p>', render("[out](https://example.com)"))
  check("and cannot break out of its attribute", !/onclick="/.test(render('[out](https://example.com"onclick="x)')), render('[out](https://example.com"onclick="x)'))
}

console.log("the conversation survives following a link out of the page")
{
  // Every good answer links other notes, so the reader navigates away almost
  // immediately. Losing the thread at that exact moment is what made the chat
  // feel like it was throwing history away.
  const store = new Map()
  globalThis.sessionStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
  }

  const thread = [
    { role: "user", text: "who wrote hebrews" },
    { role: "assistant", text: "The vault does not have a note on that yet." },
  ]
  saveHistory(thread)
  check("a thread saved on one page loads on the next", JSON.stringify(loadHistory()) === JSON.stringify(thread))

  store.set("chat-history", "{not json")
  check("garbage in storage is ignored rather than thrown", loadHistory().length === 0)

  store.set("chat-history", JSON.stringify(["nonsense", { role: "user" }]))
  check("entries with no text are dropped", loadHistory().length === 0)

  // Private browsing and blocked site data make the accessor itself throw.
  globalThis.sessionStorage = {
    getItem() {
      throw new Error("blocked")
    },
    setItem() {
      throw new Error("blocked")
    },
  }
  check("storage that throws leaves the chat working, just forgetful", loadHistory().length === 0)
  saveHistory(thread) // must not throw
  check("and saving into blocked storage is survivable", true)
  delete globalThis.sessionStorage
}

console.log("the question box grows with the question")
{
  const sheet = await readFile(resolve(repoRoot, "site", "assets", "style.css"), "utf8")
  const markup = await readFile(resolve(repoRoot, "site", "lib", "chrome.mjs"), "utf8")

  // An input never wraps, so a long question scrolls sideways out of sight.
  check("the box is a textarea, not a single line input", /<textarea class="chat-input"/.test(markup))

  const inputRule = sheet.match(/^\.chat-input \{[^}]*\}/m)?.[0] ?? ""
  check("it grows only to a ceiling", /max-height: 8rem;/.test(inputRule), inputRule.replace(/\s+/g, " "))
  check("and scrolls past it", /overflow-y: auto;/.test(inputRule))
  // The script owns the height, so a drag handle would only fight it.
  check("the drag handle is off", /resize: none;/.test(inputRule))

  const formRule = sheet.match(/^\.chat-form \{[^}]*\}/m)?.[0] ?? ""
  check("the send button stays on the last line as the box grows", /align-items: flex-end;/.test(formRule))
}

console.log("a slow or failed answer is handled as a failure, not as an answer")
{
  const sheet = await readFile(resolve(repoRoot, "site", "assets", "style.css"), "utf8")
  const chat = await readFile(resolve(repoRoot, "site", "assets", "chat.js"), "utf8")
  const worker = await readFile(resolve(repoRoot, "worker", "index.js"), "utf8")
  const providers = await readFile(resolve(repoRoot, "worker", "providers.js"), "utf8")

  // The same question has answered in 0.7s and in 56s against the live
  // endpoint. A blinking caret alone cannot tell those apart from a hang.
  check("a slow answer says so after a few seconds", /dataset\.slow = "true"/.test(chat))
  check("and the stylesheet has something to show for it", /\.chat-assistant\[data-slow\]::before/.test(sheet))

  // A failure used to be pushed into history like any other answer: shown
  // again on the next page load as though the assistant had said it, and sent
  // back to the model as context for the following question.
  check("a failed turn is kept out of the history", /if \(!failed\) \{/.test(chat))
  check("and is marked as not being an answer", /\.chat-failed \{/.test(sheet))

  // Everything that usually goes wrong does so before any text exists, so the
  // headers are held back until the first token and those become real status
  // codes rather than error prose glued onto the answer.
  check("the worker waits for the first token before replying", /first = await chunks\.next\(\)/.test(worker))
  check("so an early failure is a status code", /return fail\(502, error\.message, echo\)/.test(worker))

  check("the too-slow message tells the reader what to do", /Try asking again/.test(TOO_SLOW))
  check("and does not talk about timeouts", !/timeout|abort/i.test(TOO_SLOW), TOO_SLOW)

  // A quota rejection used to arrive in the bubble as raw API JSON telling a
  // visitor to go and check somebody else's billing details.
  for (const [name, message] of [["too busy", TOO_BUSY], ["broken", BROKEN], ["too slow", TOO_SLOW]]) {
    check(
      `the "${name}" message is a sentence, not an API response`,
      !/[{}]|quota|billing|http|gemini|\d{3}/i.test(message),
      message,
    )
  }
  check("a quota rejection says when to come back", /try again in a minute/i.test(TOO_BUSY))

  // A model can return a valid stream carrying no text at all, and without a
  // check for it the reader gets an empty bubble and no idea why. On a vault
  // about religion a safety filter is the likeliest reason, which deserves
  // different wording: nothing is broken and asking again will not help.
  check("a safety block says so", noAnswer("SAFETY") === DECLINED)
  check("so does a recitation block", noAnswer("RECITATION") === DECLINED)
  check("anything else is just no answer", noAnswer("MAX_TOKENS") === NO_ANSWER)
  check("and a missing reason does not throw", noAnswer(undefined) === NO_ANSWER)
  check("an empty answer is caught rather than streamed", /if \(first\.done\)/.test(worker))
  check("with the reason kept in the log", /finishReason: \$\{stats\.finishReason/.test(worker))

  // Thinking is spent out of maxOutputTokens, so this is not the length of an
  // answer. At 800 the model was measured spending 767 thinking and answering
  // in the 29 that were left, which truncates mid sentence. Answers run 30 to
  // 80 tokens, so the ceiling has to clear observed thinking by a wide margin.
  const ceiling = Number(providers.match(/maxOutputTokens: (\d+)/)?.[1])
  check("the output ceiling leaves room to think", ceiling >= 2000, `maxOutputTokens = ${ceiling}`)
  check("and the code says why, not just what", /Thinking is spent out of this same budget/.test(providers))

  // The detail is not lost, it moves. A wrong model id used to announce itself
  // in the chat, which is how the thinking_level mistake was caught.
  check("the status and the API's own words still reach the log", /console\.log\(`gemini \$\{response\.status\}/.test(providers))

  // Gemini's free tier limit for Flash is around five a minute, measured. Ours
  // was twelve, so it was not protecting the quota at all.
  const limit = Number(worker.match(/const RATE_LIMIT = (\d+)/)?.[1])
  check("our own limit is not looser than the model's", limit <= 6, `RATE_LIMIT = ${limit}`)

  // Measured on the live endpoint: about a quarter of free tier requests take
  // over twenty seconds while the rest answer in two or three, and spacing
  // them out does not change it. Waiting one out is worse than starting over.
  check("a stalled request is retried rather than waited out", /const ATTEMPTS = 2/.test(providers))
  check("and abandoned well before a reader would give up", /const FIRST_TOKEN_MS = 12_000/.test(providers))
  check(
    "but never retried once text has started, which would rewrite the answer",
    /!started && !last/.test(providers),
  )

  // The log is scrolled twice on purpose. The immediate assignment forces
  // layout and is correct for what exists now, and works in a tab the browser
  // is not painting, where requestAnimationFrame never fires. The deferred one
  // catches height added after layout, which is what the caret does. Doing
  // only the deferred half leaves the log stuck wherever it was.
  const scroller = chat.match(/const scrollToEnd = \(\) => \{[\s\S]*?\n  \}/)?.[0] ?? ""
  check("the log is scrolled immediately", /^\s*log\.scrollTop = log\.scrollHeight$/m.test(scroller), scroller)
  check("and again after the next frame", /requestAnimationFrame/.test(scroller))
  check("a new message always scrolls into view", /\/\/ Unconditional/.test(chat))

  // Following is state, not a per chunk measurement: the deferred scroll means
  // measuring during streaming reads the position from before it and wrongly
  // concludes the reader has scrolled away.
  check("whether to follow is held as state", /let following = true/.test(chat))
  check("and only a real scroll changes it", /log\.addEventListener\("scroll"/.test(chat))
  // \s+ rather than \n: git hands these files back with CRLF on Windows.
  check("asking something always re-follows", /following = true\s+say\("user"/.test(chat))
}

console.log("a person's dates are read off the note, not written into it")
{
  const { notePage } = await import("./lib/templates.mjs")
  const dist = resolve(repoRoot, "dist")
  const page = await readFile(resolve(dist, "people/thomas-aquinas/index.html"), "utf8")
  const life = (html) => html.match(/<p class="life">[\s\S]*?<\/p>/)?.[0] ?? ""
  const words = (html) => life(html).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()

  check("the line is on the page", life(page).length > 0, life(page))
  check("with the dates in it", /Born c\. 1225, near Aquino/.test(words(page)), words(page))
  check("and where they worked", /Paris, Orvieto, Rome, Naples/.test(words(page)), words(page))

  // The same three keys on every person, rendered in one shape. Written into
  // the prose instead, they come out in a different order on every note, and
  // the hover card spends its 155 characters on dates.
  const sample = (frontmatter) =>
    notePage({
      note: {
        title: "X",
        frontmatter,
        status: null,
        tags: [],
        html: "",
        headings: [],
        backlinks: [],
        section: { dir: "People", kind: "note", pill: "Person", label: "People" },
      },
      root: "../../",
      dateLabel: "Updated today",
      sections: SECTIONS,
      notes: [],
      assets: {},
    })

  // Someone still alive has no death to record, and the honest statement is
  // about the note rather than about them: nobody rechecks a birth year every
  // week. The date it is true as of is the one already under the title.
  const living = sample({ born: "1962, Helsinki" })
  check("a living person is not given a death", !/died/.test(words(living)), words(living))
  check("and the word says what it rests on", /title="No death recorded when this note was last updated"/.test(living))
  check("the qualifying date is already on the page", /Updated today/.test(living))

  // Every other kind of note has none of these keys and gets no line at all.
  check("a note with no dates carries no line", life(sample({})) === "", life(sample({})))
  const claim = await readFile(resolve(dist, "claims/jesus-existed/index.html"), "utf8")
  check("nor does a claim", life(claim) === "", life(claim))
}

console.log("the author's points sit at the foot of the note, as written")
{
  const { notePage } = await import("./lib/templates.mjs")
  const sheet = await readFile(resolve(clientDir, "style.css"), "utf8")

  // Frontmatter, not prose. The same block list form as tags, read by the same
  // parser, so the list never enters the body, the word count, the search text
  // or the sentences the pipeline rules on.
  const parsed = parseFrontmatter(
    "---\nstatus: stub\npoints:\n  - Explain the spear wound\n  - Compare with Tacitus\n---\n# Description\nBody",
    "t",
  )
  check("points parse as a list", parsed.data.points.length === 2 && parsed.data.points[1] === "Compare with Tacitus")
  check("and stay out of the body", parsed.body === "# Description\nBody")
  const bare = parseFrontmatter("---\npoints: []\n---\nBody", "t")
  check("an empty list is no points", Array.isArray(bare.data.points) && bare.data.points.length === 0)

  const sample = (points) =>
    notePage({
      note: {
        title: "X",
        frontmatter: {},
        status: "drafted",
        tags: [],
        points,
        html: "<p>The body.</p>",
        headings: [],
        backlinks: [],
        section: { dir: "Claims", kind: "claim", label: "Claims" },
      },
      root: "../../",
      dateLabel: "Updated today",
      sections: SECTIONS,
      notes: [],
      assets: {},
    })
  const block = (html) => html.match(/<details class="points">[\s\S]*?<\/details>/)?.[0] ?? ""

  // Folded by default and placed last: a reader who wants to know what the
  // author set out to cover opens it, everyone else reads past one line.
  const page = sample(["Explain the spear wound", "A point with <b>markup</b> & an ampersand"])
  check("a note with points carries the folded list", block(page).length > 0)
  check("closed by default", !/<details class="points"[^>]*\sopen/.test(page))
  check("the count sits on the summary", /<summary>Author's points<span class="tree-count">2<\/span><\/summary>/.test(block(page)))
  check("each point is kept as written", /<li>Explain the spear wound<\/li>/.test(block(page)))
  check("and escaped, never rendered", /<li>A point with &lt;b&gt;markup&lt;\/b&gt; &amp; an ampersand<\/li>/.test(block(page)))
  check("it comes after the prose and the backlinks", page.indexOf('<details class="points">') > page.indexOf("Linked from"))
  const body = page.match(/<div class="note-body">([\s\S]*?)<\/div>/)?.[1] ?? ""
  check("and stays out of the prose", body === "<p>The body.</p>", body)

  check("a note with an empty list carries no block", block(sample([])) === "")
  check("nor does a note that never had the key", block(sample(undefined)) === "")

  check("the summary reads as a control", /\.points summary \{[^}]*cursor: pointer/.test(sheet))
  check("and keeps its focus ring", /\.points summary:focus-visible \{/.test(sheet))
}

console.log("a sourced note names the models that sourced it, very small at its foot")
{
  const { notePage } = await import("./lib/templates.mjs")
  const sheet = await readFile(resolve(clientDir, "style.css"), "utf8")

  const parsed = parseFrontmatter("---\nstatus: sourced\nsourced-with:\n  - Model A\n  - Model B\n---\nBody", "t")
  check("the models parse as a list", parsed.data["sourced-with"].join("|") === "Model A|Model B")

  const sample = (status, sourcedWith) =>
    notePage({
      note: {
        title: "X",
        frontmatter: {},
        status,
        tags: [],
        points: ["A point"],
        sourcedWith,
        html: "<p>The body.</p>",
        headings: [],
        backlinks: [],
        section: { dir: "Claims", kind: "claim", label: "Claims" },
      },
      root: "../../",
      dateLabel: "Updated today",
      sections: SECTIONS,
      notes: [],
      assets: {},
    })
  const line = (html) => html.match(/<p class="sourced-with">[\s\S]*?<\/p>/)?.[0] ?? ""

  const page = sample("sourced", ["Model A", "Model <B>"])
  check("a sourced note names its models", line(page) === '<p class="sourced-with">Sourced with Model A + Model &lt;B&gt;</p>', line(page))
  check("last thing in the note", page.indexOf('class="sourced-with"') > page.indexOf('<details class="points">') && page.indexOf('class="sourced-with"') < page.indexOf("</article>"))
  check("a stale note keeps the line", line(sample("sourced-stale", ["Model A"])) !== "")
  check("a draft never shows it", line(sample("drafted", ["Model A"])) === "")
  check("nor does a stub", line(sample("stub", ["Model A"])) === "")
  check("nor a note without the key", line(sample("sourced", [])) === "" && line(sample("sourced", undefined)) === "")
  check("and it is set small", /\.sourced-with \{[^}]*font-size: 0\.7rem/.test(sheet))
}

console.log("a stale note was verified once and says so everywhere the status shows")
{
  const { notePage } = await import("./lib/templates.mjs")
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const corpus = JSON.parse(await readFile(resolve(repoRoot, "dist", "chat-corpus.json"), "utf8"))
  const home = await readFile(resolve(repoRoot, "dist", "index.html"), "utf8")

  // Four statuses, three looks. Dashed is unverified, solid is sourced, and
  // stale is dotted: it passed a verifier under an earlier version of the
  // pipeline and is due a fresh check, so it must read as neither of the others.
  check("the sheet styles the stale pill", /\.pill-status\[data-status="sourced-stale"\] \{[^}]*border-style: dotted/.test(sheet))
  check("and not as the unverified pair", !/\.pill-status\[data-status="sourced-stale"\][^{]*\{[^}]*dashed/.test(sheet))

  const page = notePage({
    note: {
      title: "X",
      frontmatter: {},
      status: "sourced-stale",
      tags: [],
      html: "<p>The body.</p>",
      headings: [],
      backlinks: [],
      section: { dir: "Claims", kind: "claim", label: "Claims" },
    },
    root: "../../",
    dateLabel: "Updated today",
    sections: SECTIONS,
    notes: [],
    assets: {},
  })
  check("the note page wears the pill", /<span class="pill pill-status" data-status="sourced-stale">sourced-stale<\/span>/.test(page))

  // The home page counts stale apart from stub and drafted, since those have
  // never been checked and stale has. The sentence only appears when there is
  // something to count, so the check follows the vault as it stands.
  const staleCount = corpus.notes.filter((n) => n.status === "sourced-stale").length
  const sentence = /\d+ are marked sourced-stale: sourced under an earlier version of the process and due a fresh check\./
  check("the home summary counts stale on its own", staleCount ? sentence.test(home) : !sentence.test(home), `${staleCount} stale notes`)
  check("and never folds it into the unverified count", !/marked stub or drafted[^.]*stale/.test(home))
}

console.log("the lint reads the rules the templates promise")
{
  const { HEADINGS, MAY_LINK, lintNote, urlsOf } = await import("./lint.mjs")
  const sec = (kind, dir) => ({ kind, dir })
  const S = { arg: sec("argument-against", "Arguments Against"), claim: sec("claim", "Claims"), term: sec("term", "Glossary") }
  const make = (section, type, body, extra = {}) => ({
    title: extra.title ?? "X",
    section,
    body,
    frontmatter: { type, status: "sourced", ...extra.fm },
    status: extra.fm?.status ?? "sourced",
  })
  const notes = [
    make(S.arg, "argument", "", { title: "Other Argument" }),
    make(S.claim, "claim", "", { title: "A Claim" }),
    make(S.term, "term", "", { title: "A Term" }),
  ]
  const resolveTitle = (t) => notes.find((n) => n.title === t) ?? null
  const lint = (note, raw = "---\n---\n") => lintNote(note, { resolve: resolveTitle, raw })
  const argBody = (desc, countered = "- y") => `# Description\n${desc}\n# Based On\n- x\n# Countered By\n${countered}\n# Limits\n- z\n# Related\n- w\n`
  const claimBody = (desc) => `# Description\n${desc}\n# Origins\nx\n# Based On\nx\n# Carries\nx\n# Disputed By\nx\n# Limits\nx\n`
  const fails = (note, raw) => lint(note, raw).fails

  const good = lint(make(S.arg, "argument", argBody("Claim.[^a]\n\n[^a]: A source.")))
  check("a node to template has no failures", good.fails.length === 0, good.fails.join("; "))
  check("the heading order is the template's", fails(make(S.arg, "argument", "# Description\nx\n# Limits\n- z\n")).some((f) => /headings/.test(f)))
  check("a claim may not link an argument", fails(make(S.claim, "claim", claimBody("[[Other Argument]]"))).some((f) => /up the stack/.test(f)))
  check("an argument's Description may not link an argument", fails(make(S.arg, "argument", argBody("[[Other Argument]]"))).some((f) => /Description links/.test(f)))
  check("but its Countered By may", fails(make(S.arg, "argument", argBody("x", "- [[Other Argument]]"))).length === 0)
  check("any node may link a term", fails(make(S.claim, "claim", claimBody("[[A Term|term]]"))).length === 0)
  check("a broken link fails", fails(make(S.arg, "argument", argBody("[[Nope]]"))).some((f) => /matches no note/.test(f)))
  check("an em dash fails", fails(make(S.arg, "argument", argBody("one \u2014 two"))).some((f) => /em dash/.test(f)))
  check("an en dash inside a range does not", fails(make(S.arg, "argument", argBody("Genesis 2:16\u201317 and pp. 80\u201382"))).length === 0)
  check("a spaced en dash does", fails(make(S.arg, "argument", argBody("one \u2013 two"))).some((f) => /en dash as punctuation/.test(f)))
  check("a spaced hyphen does", fails(make(S.arg, "argument", argBody("one - two"))).some((f) => /hyphen as a dash/.test(f)))
  check("a citation's own dash is left alone", fails(make(S.arg, "argument", argBody('Claim.[^a]\n\n[^a]: Feser, "Nozick (1938\u20142002)".'))).length === 0)
  check("a marker without a citation fails", fails(make(S.arg, "argument", argBody("Claim.[^b]"))).some((f) => /no citation/.test(f)))
  check("a citation nobody cites fails", fails(make(S.arg, "argument", argBody("Claim.\n\n[^b]: Unused."))).some((f) => /never cited/.test(f)))
  check("an inline tag list fails", fails(make(S.arg, "argument", argBody("x")), "---\ntags: [hell, justice]\n---\n").some((f) => /inline list/.test(f)))
  check("an empty one does not", fails(make(S.arg, "argument", argBody("x")), "---\ntags: []\n---\n").length === 0)
  check("an empty heading fails off a stub", fails(make(S.arg, "argument", argBody("x").replace("- w", ""))).some((f) => /Related is empty/.test(f)))
  check("and passes on one", fails(make(S.arg, "argument", argBody("x").replace("- w", ""), { fm: { status: "stub" } })).length === 0)
  const thin = lint(make(S.arg, "argument", argBody("Short.")))
  check("length is a warning, not a failure", thin.fails.length === 0 && thin.warns.some((w) => /under 500/.test(w)), thin.warns.join("; "))
  // One inscription or one paper is short, and padding it to a floor would
  // put words in the vault that carry nothing. The ceiling still holds.
  const evidence = (desc) => make(sec("evidence", "Evidence"), "evidence", `# Description\n${desc}\n# Shows\nx\n# Limits\nx\n# Source\nx\n`)
  check("a short evidence note is not thin", !lint(evidence("Short.")).warns.some((w) => /under 500/.test(w)), lint(evidence("Short.")).warns.join("; "))
  check("a long one is still long", lint(evidence(Array(2100).fill("word").join(". "))).warns.some((w) => /over 2000/.test(w)))
  // Related is a list of links that grows with the vault, so it is not counted.
  const related = (desc, n) => lint(make(S.arg, "argument", argBody(desc).replace("- w", `- ${Array(n).fill("word").join(". ")}`))).warns
  check("Related does not push a node over", !related(Array(1900).fill("word").join(". "), 300).some((w) => /over 2000/.test(w)))
  check("nor lift a thin one", related("Short.", 600).some((w) => /under 500/.test(w)))
  check("a long sentence is a warning", lint(make(S.arg, "argument", argBody(Array(40).fill("word").join(" ") + "."))).warns.some((w) => /over 30 words/.test(w)))
  check("and neither is read on a draft", lint(make(S.arg, "argument", argBody("Short."), { fm: { status: "drafted" } })).warns.length === 0)
  check("the lint knows every kind the site has", Object.keys(HEADINGS).length === 5 && Object.keys(MAY_LINK).length === 5)
  const models = { "sourced-with": ["Model A"] }
  check("a sourced note without its models is a warning", good.warns.some((w) => /no sourced-with/.test(w)), good.warns.join("; "))
  check("and not once it names them", !lint(make(S.arg, "argument", argBody("Short."), { fm: models })).warns.some((w) => /sourced-with/.test(w)))
  check("a stale note without its models is a warning too", lint(make(S.arg, "argument", argBody("x"), { fm: { status: "sourced-stale" } })).warns.some((w) => /no sourced-with/.test(w)))
  check("a draft that names models fails", fails(make(S.arg, "argument", argBody("x"), { fm: { ...models, status: "drafted" } })).some((f) => /sourced-with on a drafted/.test(f)))
  check("so does a stub", fails(make(S.arg, "argument", argBody("x"), { fm: { ...models, status: "stub" } })).some((f) => /sourced-with on a stub/.test(f)))
  check("an inline model list fails", fails(make(S.arg, "argument", argBody("x"), { fm: models }), "---\nsourced-with: [Model A]\n---\n").some((f) => /inline list/.test(f)))
  const urls = urlsOf(new Map([["a", "See [DNB](https://en.wikisource.org/wiki/Clarke,_Samuel_(1675-1729)) and <https://example.org/x>."]]))
  check("a source URL keeps its own brackets and loses the link's", urls.join(" ") === "https://en.wikisource.org/wiki/Clarke,_Samuel_(1675-1729) https://example.org/x", urls.join(" "))
}

console.log("the queue reads its own entries and lists the gaps")
{
  const { anchor, lintEntry, nodesOf, parseQueue, renderGaps } = await import("./queue.mjs")
  const file = [
    "# A Node",
    "",
    "## Run record",
    "Built: 2026-11-01, source-node, Source mode",
    "**Status:** not an entry",
    "",
    "---",
    "",
    "### V1. Smith's page, and which edition",
    "**Status:** partial",
    "**Kind:** page",
    "**Node:** `Claims/A Node`, and `People/Jane Smith`",
    "**Source:** Smith, *Book* (Press, 1990)",
    "**What is open:** the page",
    "**Needs:** Smith 1990, Book",
    "**Tried:** 2026-11-01, clear-queue: full text search found the phrase",
    "2026-11-02, clear-queue: no preview",
    "",
    "---",
    "",
    "### V2. A record",
    "**Status:** confirmed",
    "**Node:** `Claims/A Node`",
    "**Source:** x",
    "**What is open:** nothing",
  ].join("\r\n")
  const [one, two, ...rest] = parseQueue(file, "A Node.md")
  check("entries start at their headings, not at the run record", one?.id === "V1" && two?.id === "V2" && rest.length === 0)
  check("a field runs on over the lines under it", one.fields.Tried.split("\n").length === 2, one.fields.Tried)
  check("every node an entry names is read", nodesOf(one).join("|") === "Claims/A Node|People/Jane Smith")
  check("a well formed gap has nothing to say", lintEntry(one).fails.length + lintEntry(one).warns.length === 0)
  const bad = { ...one, fields: { ...one.fields, Status: "done", Kind: "book" } }
  check("an unknown status fails", lintEntry(bad).fails.some((f) => /status "done"/.test(f)))
  check("so does an unknown kind", lintEntry(bad).fails.some((f) => /kind "book"/.test(f)))
  check("a node the vault lacks fails", lintEntry(one, (n) => n !== "People/Jane Smith").fails.some((f) => /People\/Jane Smith/.test(f)))
  const untried = { ...one, fields: { ...one.fields, Tried: undefined, Kind: undefined } }
  check("a gap not yet tried is a warning", lintEntry(untried).warns.includes("never tried") && lintEntry(untried).warns.includes("no kind"))
  check("a settled entry needs no attempt or kind", lintEntry(two).warns.length === 0)
  check("anchors follow GitHub's", anchor("V1. Smith's page, and which edition") === "v1-smiths-page-and-which-edition")
  const pending = { ...one, id: "V3", title: "Wrong date", fields: { ...one.fields, Status: "pending" } }
  const gaps = renderGaps([one, two, pending])
  check("the gap list counts what is open", /1 pending, 1 partial, 0 open\. 1 closed\./.test(gaps), gaps.split("\n")[4])
  check("a known error comes first under its node", gaps.indexOf("[V3]") < gaps.indexOf("[V1]"))
  check("a settled entry is not a gap", !gaps.includes("[V2]"))
  check("one work closes every gap that needs it", /\*\*Smith 1990, Book\*\* closes 2:/.test(gaps))
  check("and the links reach the entry", gaps.includes("(A%20Node.md#v1-smiths-page-and-which-edition)"))
}

console.log("a switch in the header shows only sourced notes")
{
  const dist = resolve(repoRoot, "dist")
  const page = await readFile(resolve(dist, "index.html"), "utf8")
  const note = await readFile(resolve(dist, "claims/jesus-existed/index.html"), "utf8")
  const sheet = await readFile(resolve(repoRoot, "site/assets/style.css"), "utf8")
  const [sourced, search, graphs, tags] = await Promise.all(["sourced.js", "search.js", "graphs.js", "tags.js"].map(client))
  const graph = await readGraphData()

  const at = (needle) => page.indexOf(needle)
  // On is the default: a first visit shows the vault the way the author can
  // vouch for it, and only a reader who switched it off sees the rest.
  check("the header carries the switch, on", /<button type="button" class="sourced-toggle" aria-pressed="true"/.test(page))
  check(
    "right of the view switch and before the font picker",
    at('class="view-switch"') < at('class="sourced-toggle"') && at('class="sourced-toggle"') < at('class="font-picker"'),
  )

  // What it hides by: every link to a note in a list names the note's status.
  const tree = page.match(/<nav class="tree"[\s\S]*?<\/nav>/)?.[0] ?? ""
  const treeLinks = [...tree.matchAll(/data-note="[^"]*"( data-status="[^"]+")?/g)]
  check("every note in the tree carries its status", treeLinks.length > 0 && treeLinks.every((m) => m[1]))
  check("so does every card on a list page", /<li><a href="[^"]*" data-note="[^"]*" data-status="/.test(page))
  check("and every note a page is linked from", /class="backlinks"[\s\S]*?data-note="[^"]*" data-status="/.test(note))
  check("and every node on the map", graph.nodes.every((n) => typeof n.status === "string"))

  // Applied before first paint, like the theme, and hidden by the sheet rather
  // than by script, so nothing unsourced flashes onto the page.
  const headScript = page.match(/<script>([\s\S]*?)<\/script>/)?.[1] ?? ""
  check(
    "the head script applies the remembered choice",
    headScript.includes('localStorage.getItem("sourcedOnly")!=="0"') && headScript.includes("d.dataset.sourcedOnly"),
  )
  check("the sheet hides what is not sourced", sheet.includes(':root[data-sourced-only] li:has(> a[data-status]:not([data-status="sourced"]))'))
  check("the label gives way on a phone", /\.sourced-toggle span \{\s*display: none/.test(sheet))
  check("the choice is remembered", sourced.includes('writeText(KEY, sourcedOnly() ? "1" : "0")'))

  // Every list the client builds itself reads the switch too.
  check("the search filters its index", /sourcedOnly\(\) \? notes\.filter\(\(n\) => n\.status === "sourced"\)/.test(search))
  check("the graphs drop unsourced nodes but keep the one they were opened on", /n\.status === "sourced" \|\| n\.id === keep/.test(graphs))
  check("and rebuild on a change", /onSourcedChange\(\(\) => rebuild\(\)\)/.test(graphs))
  check("the tags filter counts only what passes", /passes\(title\)/.test(tags) && /onSourcedChange\(paint\)/.test(tags))
}

console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`)
process.exitCode = failures === 0 ? 0 : 1
