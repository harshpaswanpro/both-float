// The same model as src/lots/model.py. tests/test_lots.py checks that both give the same lots.
export const RULES = ['arrive', 'supplier', 'test', 'sort']
const { min, max, exp, log, sqrt, cos, PI } = Math, sum = a => a.reduce((x, y) => x + y, 0)
const rng = seed => { let s = Number(BigInt(seed) * 2654435761n & 0xFFFFFFFFn) >>> 0; const u = () => { s = s + 0x6D2B79F5 >>> 0; let t = Math.imul(s ^ s >>> 15, s | 1); t = (t ^ t + Math.imul(t ^ t >>> 7, t | 61)) >>> 0; return ((t ^ t >>> 14) >>> 0) / 4294967296 }; return { u, n: () => { const a = u(), b = u(); return sqrt(-2 * log(1 - a)) * cos(2 * PI * b) } } }
export const suppliers = c => { const r = rng(77); return Array.from({ length: c.suppliers }, () => c.usual[0] * exp(c.usual[1] * r.n())) }
export function bags(c, day) {
  const r = rng(day * 7919 + 13), sup = suppliers(c), z = c.noise, out = []
  while (out.length < c.batches) {
    const s = Math.floor(r.u() * c.suppliers), k = min(2 + Math.floor(r.u() * 4), c.batches - out.length)
    for (let i = 0; i < k; i++) { const pp = min(40, sup[s] * exp(c.batch_spread * r.n())), a = r.n(), b = r.n(), d = r.n(); out.push({ id: out.length, s, pp, read: [.9 * pp + z[0] * a, 6 + .8 * pp + z[1] * b, .7 * pp + z[2] * d] }) }
  }
  return out
}
export const guess = (m, b, rule) => rule === 'supplier' ? m.past[b.s] : max(0, m.w[0] + m.w[1] * b.read[0] + m.w[2] * b.read[1] + m.w[3] * b.read[2])
export function plan(c, m, day, rule) {
  const bs = bags(c, day), size = c.batches / c.lots, cut = (a, n) => Array.from({ length: n }, (_, i) => a.slice(i * size, (i + 1) * size))
  if (rule === 'arrive') return { bags: bs, lots: cut(bs, c.lots) }
  for (const b of bs) b.guess = guess(m, b, rule)
  const by = (a, b) => b.guess - a.guess || a.id - b.id, order = [...bs].sort(by)
  if (rule === 'sort') { for (const b of order.slice(0, c.sort_bags)) { b.was = b.pp; b.pp *= 1 - c.sort_removes; b.guess *= 1 - c.sort_removes } order.sort(by) }
  let give = 0; while (give < c.lots - 1 && sum(order.slice(give * size).map(b => b.guess)) / (order.length - give * size) > c.limit - c.margin) give++
  const good = Array.from({ length: c.lots - give }, () => [])
  for (const b of order.slice(give * size)) { let g = null, gs = 0; for (const x of good) { if (x.length >= size) continue; const s = sum(x.map(y => y.guess)); if (!g || s < gs || s === gs && x.length < g.length) { g = x; gs = s } } g.push(b) }
  return { bags: bs, lots: [...good, ...cut(order, give)] }
}
export const share = lot => sum(lot.map(b => b.pp)) / lot.length
export function score(c, m, rule, days = c.days) { let ok = 0; for (let d = 1; d <= days; d++) for (const l of plan(c, m, d, rule).lots) ok += share(l) <= c.limit; return 100 * ok / (days * c.lots) }
