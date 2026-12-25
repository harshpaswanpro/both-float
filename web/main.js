import { $, calm, makeStage, makeSound, veil } from './stage.js'
import { makeMill, HANG, SILO } from './mill.js'
import D from './data.json'
import { bags, guess, plan, share, score, RULES } from './model.js'

const C = D.config, MINI = { ...C, batches: 10, lots: 2, sort_bags: 1 }, DAYS = [416, 349, 202], NAME = { arrive: 'In order of arrival', supplier: 'Mix by supplier history', test: 'Test each sack, then mix', sort: 'Test, mix, and pick caps' }, f1 = x => x.toFixed(1) + '%'
const st = makeStage($('gl'), 'plant.jpg'), snd = makeSound($('sound')); let H = null, mode = 'intro', turn = 0, g = null, S = { rule: 'test', limit: 5, picked: C.sort_bags }, day = 4, memo = {}, tick = 0
$('intro').querySelector('h1').innerHTML = [...'Both float'].map(c => c === ' ' ? '<span class="gap"></span>' : `<span aria-hidden="true">${c}</span>`).join('')
const tall = () => innerWidth < innerHeight, VIEW = { intro: () => tall() ? [[-1, 2.2, 8.6], [0, 1.6, -2], 64] : [[-4.6, 2.3, 8], [-2.2, 1.45, -2], 58], play: () => tall() ? [[0, 2.4, 9.2], [0, -.35, -1.5], 66] : [[0, 1.95, 7.1], [0, 1.02, -1.5], 54], cmp: () => tall() ? [[15.8, 4, 17.5], [15.8, -4.4, -3.4], 68] : [[13.4, 2.6, 7.6], [15.9, 1.35, -3.4], 58] }
const show = m => { for (const k of ['intro', 'play', 'cmp']) $(k).hidden = k !== m; st.pins([]) }, goto = (v, s = 1.6, w = .2) => { mode = v; st.fly(...VIEW[v](), s, w) }

// ---------- ten sacks, two lots ----------
// on a phone the sacks hang in two rows
const spot = i => tall() ? [-1.75 + (i % 5) * .88, i < 5 ? 2.5 : .95, i < 5 ? -1.5 : -.2] : HANG(i)
function begin() { const bs = bags(MINI, DAYS[turn++ % 3]); for (const b of bs) b.guess = guess(D.learned, b, 'test'); g = { bs, lot: Array(10).fill(0), clean: -1, step: 'mix', over: false }; if (H) { bs.forEach((b, i) => H.fill(i, b.guess, turn * 7)); place(); if (tall()) H.settle() } show('play'); snd.room(.06, 900); goto('play', mode === 'intro' ? 1.8 : .8); draw() }
const place = () => { if (H) g.lot.forEach((l, i) => { const [x, y, z] = spot(i); tall() ? H.put(i, x, y, z) : H.put(i, x, y - (l ? .42 : 0), z + (l ? .5 : 0)) }) }
const val = (b, i, real) => (real ? b.pp : b.guess) * (i === g.clean ? 1 - C.sort_removes : 1), mean = (l, real) => { const L = g.bs.map((b, i) => [b, i]).filter(([, i]) => g.lot[i] === l); return L.reduce((a, [b, i]) => a + val(b, i, real), 0) / (L.length || 1) }
function draw(k = -1) {
  const n = g.lot.filter(Boolean).length, real = g.over; if (H) st.pins(g.bs.map((b, i) => { const [x, y, z] = spot(i), v = val(b, i, real); return { at: [x, y - (tall() ? .05 : g.lot[i] ? .3 : -.1), z + (g.lot[i] && !tall() ? .95 : .5)], html: `${v.toFixed(1)}${i === g.clean ? '<small>picked</small>' : g.lot[i] ? '<small>first lot</small>' : ''}`, cls: `tag ${g.lot[i] ? 'a' : ''}`, go: g.over ? null : () => tap(i) } }))
  const a = mean(1, real), z = mean(0, real); $('lots').innerHTML = [['First lot', a, n], ['Second lot', z, 10 - n]].map(([t, v, m]) => `<div class="${m !== 5 ? '' : v <= C.limit ? 'ok' : 'bad'}"><b>${m ? f1(v) : '0'}</b><span>${t}, ${m} of 5 sacks</span></div>`).join('')
  if (g.over) return; const pick = g.step === 'pick'
  $('who').textContent = pick ? (g.clean < 0 ? 'Clean one sack by hand' : `Sack ${g.clean + 1} is clean`) : 'Choose five sacks for the first lot'
  $('msg').textContent = pick ? 'Two workers have time to pick the caps out of one sack. That removes 70% of them. Which sack?' : 'The number on each sack is the quick test: how much of it is caps, in percent. It can be off by half a point or more, so leave some room below 5%.'
  $('acts').innerHTML = g.bs.map((b, i) => `<button class="sr" data-i="${i}" aria-pressed="${!!g.lot[i]}">Sack ${i + 1}, ${b.guess.toFixed(1)} percent</button>`).join('') + (pick ? '' : `<button id="pick" ${g.clean < 0 ? '' : ''}>${g.clean < 0 ? 'Clean a sack by hand' : 'Clean a different sack'}</button>`) + `<button class="go" id="mix" ${n === 5 ? '' : 'disabled'}>Mix both lots</button>` + (pick ? '<button id="back">Back to choosing</button>' : '')
  $('acts').querySelectorAll('[data-i]').forEach(e => e.onclick = () => tap(+e.dataset.i)); $('pick') && ($('pick').onclick = () => { g.step = 'pick'; draw(); $('back').focus() }); $('back') && ($('back').onclick = () => { g.step = 'mix'; draw(); $('pick').focus() }); $('mix').onclick = mix; if (k >= 0) $('acts').querySelector(`[data-i="${k}"]`)?.focus({ preventScroll: true })
}
function tap(i) { if (!g || g.over) return; if (g.step === 'pick') { g.clean = g.clean === i ? -1 : i; if (H) g.bs.forEach((b, j) => H.fill(j, val(b, j), turn * 7)); snd.hiss(.4, 4000, .06); if (g.clean >= 0) g.step = 'mix' } else { if (!g.lot[i] && g.lot.filter(Boolean).length === 5) { $('msg').textContent = 'The first lot is full. Tap one of its sacks to take it out.'; return } g.lot[i] = +!g.lot[i]; snd.tone([g.lot[i] ? 520 : 390], 'sine'); place() } draw(i) }
function mix() {
  g.over = true; if (H) g.bs.forEach((b, j) => H.fill(j, val(b, j, true), turn * 7)); draw(); const a = mean(1, true), z = mean(0, true), good = (a <= C.limit) + (z <= C.limit), d = DAYS[(turn - 1) % 3], q = plan(MINI, D.learned, d, 'sort').lots.map(share), o = plan(MINI, D.learned, d, 'arrive').lots.map(share); good === 2 ? snd.good() : snd.bad(); snd.hiss(1.2, 700, .1)
  $('who').textContent = ['Both lots were refused', 'One lot passed', 'Both lots passed'][good]; $('msg').textContent = `The laboratory found ${f1(a)} and ${f1(z)}. The computer cleaned the worst sack, spread the rest and got ${q.map(f1).join(' and ')}. In order of arrival, it would be ${o.map(f1).join(' and ')}.`
  $('acts').innerHTML = '<button class="go" id="more">Compare four ways</button><button id="again">Try ten other sacks</button>'; $('more').onclick = compare; $('again').onclick = begin; $('more').focus({ preventScroll: true })
}
st.click = r => { if (mode === 'play' && H && g && !g.over) { const i = H.pick(r); if (i >= 0) tap(i) } }; st.hover = r => { if (H) $('gl').style.cursor = mode === 'play' && !g?.over && H.pick(r) >= 0 ? 'pointer' : '' }

// ---------- eight silos ----------
const conf = () => ({ ...C, limit: S.limit, sort_bags: S.picked }), pct = r => memo[[r, S.limit, r === 'sort' ? S.picked : 0]] ??= score(conf(), D.learned, r)
function compare() { veil(() => { show('cmp'); goto('cmp', 0, .4); snd.room(.07, 500); table() }) }
function table() {
  const n = Math.round, v = n(pct(S.rule)), a = n(pct('arrive')); $('tabs').innerHTML = RULES.map(r => `<button data-r="${r}" aria-pressed="${r === S.rule}"><span>${NAME[r]}</span><b>${n(pct(r))}%</b><span>of lots pass</span></button>`).join(''); $('tabs').querySelectorAll('button').forEach(e => e.onclick = () => { S.rule = e.dataset.r; table(); $('tabs').querySelector(`[data-r=${S.rule}]`).focus() })
  $('say').textContent = { arrive: 'Sacks go into the machine as trucks bring them. One bad supplier can spoil a whole lot.', supplier: `Sacks from bad suppliers are spread out. It helps only a little, because sacks from one supplier differ a lot.`, test: `Every sack is tested, and the worst ones are spread over the lots. That takes good lots from ${a}% to ${v}%.`, sort: S.picked ? `People also pick caps out of the ${S.picked} worst sacks of the day. ${v}% of lots pass.` : 'Nobody picks caps, so this is the same as testing and mixing.' }[S.rule] + ` The silos show one day.`
  $('knobs').innerHTML = [['limit', 'Limit', `${S.limit}%`, S.limit > 2, S.limit < 8], ['picked', 'Sacks picked', S.picked, S.picked > 0, S.picked < 10]].map(([k, l, t, x, y]) => `<div><span>${l}</span><button data-k="${k}" data-d="-1" aria-label="Less: ${l}" ${x ? '' : 'disabled'}>−</button><b>${t}</b><button data-k="${k}" data-d="1" aria-label="More: ${l}" ${y ? '' : 'disabled'}>+</button></div>`).join('') + '<button id="day">Another day</button>'; $('day').onclick = () => { day = day % 200 + 1; table(); $('day').focus() }
  $('knobs').querySelectorAll('[data-k]').forEach(e => e.onclick = () => { const { k, d } = e.dataset; S[k] += +d; table(); ($('knobs').querySelector(`[data-k=${k}][data-d="${d}"]:not(:disabled)`) ?? $('knobs').querySelector(`[data-k=${k}]:not(:disabled)`)).focus() })
  if (!H) return; const L = plan(conf(), D.learned, day, S.rule).lots.map(share); L.forEach((v, i) => H.silo(i, v, v <= S.limit)); st.pins(L.map((v, i) => { const [x, , z] = SILO(i); return { at: [x, 4.75 + (tall() ? .5 * (i % 2) : 0), z], html: f1(v), cls: `tag ${v <= S.limit ? 'ok' : 'bad'}` } })); st.shadows()
}
st.frame = (now, dt) => { if (H && H.frame(now, dt, calm) && ++tick % 3 === 0) st.shadows() }
st.resized = () => { if (!H || !st.home) return; st.fly(...VIEW[mode](), 0, .2); if (mode === 'play') { place(); draw() } if (mode === 'cmp') table() }
$('start').onclick = begin; $('skip').onclick = compare; $('about').onclick = () => $('info').showModal(); $('shut').onclick = () => $('info').close(); st.free = .6
document.fonts.load('600 40px Head').finally(() => { if (st.gl) { H = makeMill(); st.scene(H.scene, { exposure: .95, bloom: .14, threshold: 1.3, vignette: .25 }); bags(MINI, 416).forEach((b, i) => H.fill(i, b.pp * 1.6, 3)); plan(C, D.learned, 4, 'test').lots.map(share).forEach((v, i) => H.silo(i, v, v <= 5)) } st.start(); st.fly(...VIEW.intro(), 0, .5); if (H) { st.bake(H.scene, H.room, [0, 2, 3], .5); st.shadows() } })
window.__go = { begin, tap, mix, compare, pick: () => { g.step = 'pick' } }
