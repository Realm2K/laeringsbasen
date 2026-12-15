/**
 * Opgavegeneratorer til verden 1 ("Hvem er størst?").
 * Rene funktioner af (seed, level, skill). Talområdet afhænger af færdigheden,
 * så samme aktivitet kan bruges i flere baner og som repetition.
 */
import type { MisconceptionId } from '../core/misconceptions'
import { q } from '../core/q'
import { createRng, type Rng } from '../core/rng'
import { antalTiere, talTilOrd, tiereOgEnere, tierstaenger } from '../core/talord'
import type { Generator, IconName, Task, Visual } from './types'

/** Stort begyndelsesbogstav (sætninger, der starter med et talord). */
const stort = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1)
import { buildChoices, distinctInts, reverseDigits, supportFor, twoDifferent } from './util'

const ICONS: IconName[] = ['aeble', 'jordbaer', 'fisk', 'mariehoene', 'blomst', 'and']
const ord = talTilOrd

/** Talområde for en færdighed og et niveau. */
export function leoRange(skill: string, level: number): { min: number; max: number; minDiff: number; maxDiff?: number } {
  switch (skill) {
    case 'l1-flest5':
      return level === 1 ? { min: 1, max: 5, minDiff: 2 } : level === 2 ? { min: 1, max: 5, minDiff: 1 } : { min: 0, max: 5, minDiff: 1, maxDiff: 1 }
    case 'l2-flest10':
      return level === 1 ? { min: 1, max: 10, minDiff: 3 } : level === 2 ? { min: 1, max: 10, minDiff: 1, maxDiff: 3 } : { min: 0, max: 10, minDiff: 1, maxDiff: 1 }
    case 'l3-trappe':
      return level === 1 ? { min: 1, max: 6, minDiff: 2 } : { min: 1, max: 10, minDiff: 1 }
    case 'l4-tallinje':
      return level === 1 ? { min: 0, max: 10, minDiff: 1 } : { min: 0, max: 20, minDiff: 1 }
    case 'l5-teen':
      return { min: 11, max: 20, minDiff: 1 }
    case 'l6-tieren-foerst':
      return level <= 2 ? { min: 20, max: 99, minDiff: 1 } : { min: 10, max: 100, minDiff: 1 }
    case 'l7-tegn':
      return level === 1 ? { min: 0, max: 10, minDiff: 0 } : level === 2 ? { min: 0, max: 20, minDiff: 0 } : { min: 10, max: 99, minDiff: 0 }
    default:
      return { min: 0, max: 10, minDiff: 1 }
  }
}

const numeral = (value: number, colorDigits = false): Visual => ({ type: 'numeral', value, colorDigits })
const tens = (value: number, focus?: 'tens' | 'ones'): Visual => ({ type: 'tensones', value, focus })

/** Misforståelse når barnet vælger `wrong` i stedet for `right` ved "størst"/"mindst". */
function compareMis(right: number, wrong: number, ask: 'stoerst' | 'mindst'): MisconceptionId {
  if (right >= 10 && wrong >= 10 && right < 100 && wrong < 100) {
    if (reverseDigits(right) === wrong) return 'CIFFERVENDING'
    const sameTens = Math.floor(right / 10) === Math.floor(wrong / 10)
    const onesSayWrong = ask === 'stoerst' ? wrong % 10 > right % 10 : wrong % 10 < right % 10
    if (!sameTens && onesSayWrong) return 'ENER_FØRST'
  }
  return 'FÆRREST_FLEST'
}

// ───────────────────────── Mængder ─────────────────────────

function groupsTask(p: Parameters<Generator>[0], ask: 'flest' | 'faerrest', activity: string): Task {
  const rng = createRng(p.seed)
  const r = leoRange(p.skill, p.level)
  const max = Math.min(r.max, 10)
  const [a, b] = twoDifferent(rng, r.min, max, Math.max(1, r.minDiff), r.maxDiff)
  const icon = p.level >= 3 && p.skill === 'l1-flest5' ? 'prik' : rng.pick(ICONS)
  const right = ask === 'flest' ? Math.max(a, b) : Math.min(a, b)
  const wrong = ask === 'flest' ? Math.min(a, b) : Math.max(a, b)
  // Fælde fra niveau 2: gruppen med færrest ting tegnes større / mere spredt (STORE_TING)
  const trap = p.level >= 2 && rng.chance(0.6)
  const smallIsBig = trap
  const visualFor = (n: number): Visual => ({
    type: 'objects',
    count: n,
    icon,
    big: smallIsBig && n === Math.min(a, b),
    spread: p.level >= 2 && n === Math.min(a, b) && trap,
  })
  const wrongMis: MisconceptionId = ask === 'flest' && smallIsBig ? 'STORE_TING' : 'FÆRREST_FLEST'
  const askWord = ask === 'flest' ? 'flest' : 'færrest'
  const choices = buildChoices(
    rng,
    { label: '', speak: ord(right), visual: visualFor(right) },
    [{ label: '', speak: ord(wrong), visual: visualFor(wrong), misconception: wrongMis }],
    2,
  )
  const proof: Visual = { type: 'pairdance', a, b, iconA: icon, iconB: icon }
  return {
    activity,
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: ask === 'flest' ? 'Hvem har flest?' : 'Hvem har færrest?',
    speak: `Hvem har ${askWord}? Tryk på den gruppe, der har ${askWord}.`,
    support: 'concrete',
    response: { kind: 'choice', choices, columns: 2 },
    proof,
    explanation: `Lad os sætte dem sammen i par. ${ask === 'flest' ? 'Den, der har nogle tilbage uden makker, har flest.' : 'Den, der løber tør for makkere først, har færrest.'}`,
    hints: {
      nudge: 'Kan du sætte dem sammen to og to?',
      visual: { text: 'Se, når vi sætter dem i par.', visual: proof },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['Der er 4 fisk og 2 fisk.', 'Vi sætter dem i par: 2 par.', 'Der er 2 fisk tilbage uden makker.', 'Så har 4 fisk flest.'],
        visual: { type: 'pairdance', a: 4, b: 2, iconA: 'fisk', iconB: 'fisk' },
      },
    },
  }
}

export const genFlest: Generator = (p) => groupsTask(p, 'flest', 'l-flest')
export const genFaerrest: Generator = (p) => groupsTask(p, 'faerrest', 'l-faerrest')

export const genParring: Generator = (p) => {
  const rng = createRng(p.seed)
  const r = leoRange(p.skill, p.level)
  const [a0, b0] = twoDifferent(rng, Math.max(1, r.min), Math.min(r.max, 7), 1, p.level === 1 ? 4 : 2)
  const ask = p.level >= 3 && rng.chance(0.5) ? 'faerrest' : 'flest'
  const iconA = rng.pick(ICONS)
  const iconB = rng.pick(ICONS.filter((i) => i !== iconA))
  const bigA = p.level >= 2 && a0 < b0
  const proof: Visual = { type: 'pairdance', a: a0, b: b0, iconA, iconB }
  return {
    activity: 'l-parring',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: 'Sæt dem sammen i par',
    speak: `Træk en streg fra en ting øverst til en ting nederst, så de bliver par. Hvem har ${ask === 'flest' ? 'flest' : 'færrest'}?`,
    support: 'concrete',
    response: { kind: 'pairing', a: a0, b: b0, iconA, iconB, ask, bigA },
    proof,
    explanation: 'Se, når de står i par. Dem uden makker viser, hvem der har flest.',
    hints: {
      nudge: 'Tryk på en ting øverst og så på en ting nederst.',
      visual: { text: 'Sådan ser parrene ud.', visual: proof },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['Der er 3 æbler og 5 jordbær.', 'Vi laver 3 par.', '2 jordbær har ingen makker.', 'Så er der flest jordbær.'],
        visual: { type: 'pairdance', a: 3, b: 5, iconA: 'aeble', iconB: 'jordbaer' },
      },
    },
  }
}

// ───────────────────────── Tierramme og prikker ─────────────────────────

function frameCompare(p: Parameters<Generator>[0], kind: 'tenframe' | 'dots', activity: string): Task {
  const rng = createRng(p.seed)
  const r = leoRange(p.skill === 'l1-flest5' ? 'l2-flest10' : p.skill, p.level)
  const [a, b] = twoDifferent(rng, Math.max(r.min, 0), Math.min(r.max, 10), Math.max(1, r.minDiff), r.maxDiff)
  const ask = p.level >= 2 && rng.chance(0.35) ? 'faerrest' : 'flest'
  const support = supportFor(p.level, 2, 2) // niveau 3: kun tal, "Vis mig" viser rammen
  const right = ask === 'flest' ? Math.max(a, b) : Math.min(a, b)
  const wrong = ask === 'flest' ? Math.min(a, b) : Math.max(a, b)
  const vis = (n: number): Visual => (kind === 'tenframe' ? { type: 'tenframe', count: n } : { type: 'dots', count: n })
  const choices = buildChoices(
    rng,
    { label: support === 'abstract' ? String(right) : '', speak: ord(right), visual: support === 'abstract' ? undefined : vis(right) },
    [{ label: support === 'abstract' ? String(wrong) : '', speak: ord(wrong), visual: support === 'abstract' ? undefined : vis(wrong), misconception: 'FÆRREST_FLEST' }],
    2,
  )
  const proof: Visual = { type: 'pairdance', a, b, iconA: 'prik', iconB: 'prik', labels: [String(a), String(b)] }
  const word = ask === 'flest' ? 'flest' : 'færrest'
  return {
    activity,
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: ask === 'flest' ? 'Hvem har flest prikker?' : 'Hvem har færrest prikker?',
    speak: support === 'abstract' ? `Hvilket tal er ${ask === 'flest' ? 'størst' : 'mindst'}? ${ord(a)} eller ${ord(b)}?` : `Hvem har ${word} prikker?`,
    visual: support === 'abstract' ? { type: 'row', items: [vis(a), vis(b)], captions: [String(a), String(b)] } : undefined,
    support,
    response: { kind: 'choice', choices, columns: 2 },
    proof,
    explanation: 'Lad os sætte prikkerne sammen i par.',
    hints: {
      nudge: kind === 'tenframe' ? 'Hvor mange tomme pladser er der i rammerne?' : 'Kan du se prikkerne i små grupper?',
      visual: { text: 'Se rammerne side om side.', visual: { type: 'row', items: [vis(a), vis(b)] } },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['Den ene ramme har 7 prikker. Den anden har 5.', 'En fuld række er 5.', '7 er en fuld række og 2 mere.', 'Så har 7 flest.'],
        visual: { type: 'row', items: [{ type: 'tenframe', count: 7 }, { type: 'tenframe', count: 5 }] },
      },
    },
  }
}

export const genTierramme: Generator = (p) => frameCompare(p, 'tenframe', 'l-tierramme')
export const genPrikker: Generator = (p) => frameCompare(p, 'dots', 'l-prikker')

export const genFyldTierramme: Generator = (p) => {
  const rng = createRng(p.seed)
  const target = p.level === 1 ? rng.int(1, 5) : rng.int(4, 10)
  const copy = p.level >= 3
  return {
    activity: 'l-fyld-tierramme',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: copy ? 'Læg lige så mange prikker' : `Læg ${target} prikker`,
    speak: copy ? 'Læg lige så mange prikker i rammen, som du ser her. Tryk så på færdig.' : `Læg ${ord(target)} prikker i rammen. Tryk så på færdig.`,
    visual: copy ? { type: 'dots', count: target } : numeral(target),
    support: 'concrete',
    response: {
      kind: 'shade',
      grid: 'tenframe',
      target,
      misconceptions: [
        { value: target + 1, misconception: 'ET_FOR_MEGET', feedback: 'Der er én prik for meget. Lad os tælle sammen.' },
        { value: target - 1, misconception: 'ET_FOR_MEGET', feedback: 'Der mangler én prik. Lad os tælle sammen.' },
      ],
    },
    proof: { type: 'tenframe', count: target },
    explanation: `Sådan ser ${ord(target)} ud i rammen.`,
    hints: {
      nudge: 'Tæl højt, mens du trykker.',
      visual: { text: 'En fuld række er fem.', visual: { type: 'tenframe', count: Math.min(target, 5) } },
      worked: {
        intro: 'Her er et eksempel med seks.',
        steps: ['Først fylder vi en hel række: fem.', 'Så lægger vi én mere: seks.'],
        visual: { type: 'tenframe', count: 6 },
      },
    },
  }
}

// ───────────────────────── Tårne ─────────────────────────

export const genFindTaarn: Generator = (p) => {
  const rng = createRng(p.seed)
  const r = leoRange('l3-trappe', p.level)
  const target = rng.int(Math.max(2, r.min), r.max)
  const pool = [target + 1, target - 1, target + 2, target - 2, target + 3].filter((x) => x >= 1 && x <= 10)
  const ds = rng.shuffle(pool).slice(0, p.level === 1 ? 1 : 2)
  const tower = (n: number): Visual => ({ type: 'towers', values: [n], labels: false })
  const choices = buildChoices(
    rng,
    { label: '', speak: undefined, visual: tower(target) },
    ds.map((d) => ({ label: '', visual: tower(d), misconception: Math.abs(d - target) === 1 ? ('ET_FOR_MEGET' as const) : ('FÆRREST_FLEST' as const) })),
    3,
  )
  return {
    activity: 'l-find-taarn',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: `Find tårnet med ${target} klodser`,
    speak: `Find tårnet, der er ${ord(target)} klodser højt.`,
    visual: numeral(target),
    support: 'concrete',
    response: { kind: 'choice', choices, columns: choices.length },
    proof: { type: 'towers', values: [target], labels: true },
    explanation: `Lad os tælle klodserne nedefra: ${Array.from({ length: target }, (_, i) => ord(i + 1)).join(', ')}.`,
    hints: {
      nudge: 'Tæl klodserne nedefra og op.',
      visual: { text: 'Her er tårnet med tallet ved siden af.', visual: { type: 'towers', values: [target], labels: true } },
      worked: {
        intro: 'Her er et eksempel med tre.',
        steps: ['Vi tæller nedefra: én, to, tre.', 'Tårnet er tre klodser højt.'],
        visual: { type: 'towers', values: [3], labels: true },
      },
    },
  }
}

export const genHoejesteTaarn: Generator = (p) => {
  const rng = createRng(p.seed)
  const r = leoRange('l3-trappe', p.level)
  const n = p.level === 1 ? 2 : 3
  const vals = distinctInts(rng, n, Math.max(1, r.min), r.max)
  const ask = p.level >= 2 && rng.chance(0.4) ? 'mindst' : 'stoerst'
  const right = ask === 'stoerst' ? Math.max(...vals) : Math.min(...vals)
  const support = supportFor(p.level, 1, 2)
  const vis = (v: number): Visual | undefined => (support === 'abstract' ? undefined : { type: 'towers', values: [v], labels: support === 'picture' })
  const choices = buildChoices(
    rng,
    { label: support === 'abstract' ? String(right) : '', speak: ord(right), visual: vis(right) },
    vals.filter((v) => v !== right).map((v) => ({ label: support === 'abstract' ? String(v) : '', speak: ord(v), visual: vis(v), misconception: 'FÆRREST_FLEST' as const })),
    3,
    true,
  )
  // behold rækkefølgen fra vals, så tårnene står som på en talsti
  const ordered = vals.map((v) => choices.find((c) => c.speak === ord(v))!).filter(Boolean)
  const proof: Visual = { type: 'towers', values: vals, labels: true, highlight: right }
  return {
    activity: 'l-hoejeste-taarn',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: ask === 'stoerst' ? (support === 'abstract' ? 'Hvilket tal er størst?' : 'Hvilket tårn er højest?') : support === 'abstract' ? 'Hvilket tal er mindst?' : 'Hvilket tårn er lavest?',
    speak: support === 'abstract' ? `Hvilket tal er ${ask === 'stoerst' ? 'størst' : 'mindst'}?` : `Tryk på det tårn, der er ${ask === 'stoerst' ? 'højest' : 'lavest'}.`,
    visual: support === 'abstract' ? { type: 'towers', values: vals, labels: true } : undefined,
    support,
    response: { kind: 'choice', choices: ordered, columns: ordered.length },
    proof,
    explanation: 'Det højeste tårn er det største tal. Det laveste tårn er det mindste tal.',
    hints: {
      nudge: 'Hvilket tårn når højest op?',
      visual: { text: 'Her er tårnene side om side.', visual: { type: 'towers', values: vals, labels: true } },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['Tårnene er 2, 5 og 3 klodser høje.', 'Tårnet med 5 når højest op.', 'Så er 5 det største tal.'],
        visual: { type: 'towers', values: [2, 5, 3], labels: true, highlight: 5 },
      },
    },
  }
}

export const genTaarneOrden: Generator = (p) => {
  const rng = createRng(p.seed)
  const r = leoRange('l3-trappe', p.level)
  const n = p.level >= 3 ? 4 : 3
  const vals = distinctInts(rng, n, Math.max(1, r.min), r.max)
  const support = supportFor(p.level, 1, 2)
  const items = vals.map((v, i) => ({
    id: `i${i}`,
    label: support === 'concrete' ? '' : String(v),
    speak: ord(v),
    value: q(v),
    // tallet står på kortet (label) ved 'picture' – tårnet skal ikke også have det
    visual: support === 'abstract' ? undefined : ({ type: 'towers', values: [v], labels: false } as Visual),
  }))
  const sorted = [...vals].sort((x, y) => x - y)
  return {
    activity: 'l-taarne-orden',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: 'Byg en trappe: fra mindst til størst',
    speak: 'Byg en trappe. Tryk på det mindste først, og så det næste, til du når det største.',
    support,
    response: { kind: 'order', items, direction: 'asc' },
    proof: { type: 'towers', values: sorted, labels: true },
    explanation: 'Se trappen: hvert trin er højere end det før.',
    hints: {
      nudge: 'Hvilket tårn er det laveste?',
      visual: { text: 'Sådan ser en trappe ud.', visual: { type: 'towers', values: [1, 2, 3, 4], labels: true } },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['Tårnene er 4, 1 og 6.', 'Det laveste er 1. Så kommer 4. Det højeste er 6.', 'Trappen bliver 1, 4, 6.'],
        visual: { type: 'towers', values: [1, 4, 6], labels: true },
      },
    },
  }
}

// ───────────────────────── Tallinjen ─────────────────────────

function lineMax(skill: string, level: number): number {
  if (skill === 'l4-tallinje') return level === 1 ? 10 : 20
  return leoRange(skill, level).max <= 10 ? 10 : 20
}

export const genTallinjeStoerst: Generator = (p) => {
  const rng = createRng(p.seed)
  const max = lineMax(p.skill, p.level)
  const [a, b] = twoDifferent(rng, 0, max, 1)
  const ask = p.level >= 2 && rng.chance(0.4) ? 'mindst' : 'stoerst'
  const right = ask === 'stoerst' ? Math.max(a, b) : Math.min(a, b)
  const wrong = ask === 'stoerst' ? Math.min(a, b) : Math.max(a, b)
  const support = p.level >= 3 ? 'abstract' : 'picture'
  const line: Visual = { type: 'hopline', min: 0, max, marks: [{ value: a, tone: 'a' }, { value: b, tone: 'b' }] }
  const choices = buildChoices(
    rng,
    { label: String(right), speak: ord(right) },
    [{ label: String(wrong), speak: ord(wrong), misconception: ask === 'stoerst' ? 'TALLINJE_RETNING' : 'FÆRREST_FLEST' }],
    2,
  )
  return {
    activity: 'l-tallinje-stoerst',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: ask === 'stoerst' ? 'Hvilket tal er størst?' : 'Hvilket tal er mindst?',
    speak: `Hvilket tal er ${ask === 'stoerst' ? 'størst' : 'mindst'}? ${ord(a)} eller ${ord(b)}?`,
    visual: line,
    support,
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'hopline', min: 0, max, marks: [{ value: right, tone: 'ok' }, { value: wrong, tone: 'b' }], hop: { from: 0, to: Math.max(a, b) } },
    explanation: `Frøen hopper fra 0. Det tal, der ligger længst til højre, er størst.`,
    hints: {
      nudge: 'Hvilket tal ligger længst til højre?',
      visual: { text: 'Se, hvor tallene bor på tallinjen.', visual: line },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['3 og 8 står på tallinjen.', '8 ligger længere til højre end 3.', 'Så er 8 størst.'],
        visual: { type: 'hopline', min: 0, max: 10, marks: [{ value: 3, tone: 'b' }, { value: 8, tone: 'ok' }], hop: { from: 0, to: 8 } },
      },
    },
  }
}

export const genPlacer: Generator = (p) => {
  const rng = createRng(p.seed)
  const max = lineMax(p.skill, p.level)
  const target = rng.int(1, max - 1)
  const labelEvery = max === 10 ? 1 : p.level >= 3 ? 10 : 5
  return {
    activity: 'l-placer',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: `Hvor bor ${target}?`,
    speak: `Hjælp frøen med at finde ${ord(target)} på tallinjen. Tryk der, hvor ${ord(target)} bor.`,
    visual: numeral(target),
    support: 'picture',
    response: {
      kind: 'numberline',
      min: q(0),
      max: q(max),
      step: q(1),
      labelEvery,
      target: q(target),
      tolerance: q(max === 10 ? 0 : 1),
      closeTolerance: q(max === 10 ? 1 : 2),
      marker: 'frog',
    },
    proof: { type: 'hopline', min: 0, max, marks: [{ value: target, tone: 'ok', label: String(target) }], hop: { from: 0, to: target } },
    explanation: `Frøen hopper ${ord(target)} hop fra 0.`,
    hints: {
      nudge: max === 10 ? 'Start ved 0 og tæl hoppene.' : 'Er tallet før eller efter 10?',
      visual: { text: 'Se hvor 5, 10 og 15 bor.', visual: { type: 'hopline', min: 0, max, marks: [{ value: 5 }, { value: 10 }, ...(max > 10 ? [{ value: 15 }] : [])] } },
      worked: {
        intro: 'Her er et eksempel med syv.',
        steps: ['Vi starter ved 0.', 'Frøen hopper 7 hop.', 'Så lander den på 7.'],
        visual: { type: 'hopline', min: 0, max: 10, marks: [{ value: 7, tone: 'ok' }], hop: { from: 0, to: 7 } },
      },
    },
  }
}

export const genEtMere: Generator = (p) => {
  const rng = createRng(p.seed)
  const max = lineMax(p.skill, p.level)
  const dir: 1 | -1 = p.level >= 2 && rng.chance(0.5) ? -1 : 1
  const start = rng.int(dir === 1 ? 0 : 1, dir === 1 ? max - 1 : max)
  const right = start + dir
  const word = dir === 1 ? 'mere' : 'mindre'
  const cand: { n: number; misconception: MisconceptionId; feedback?: string }[] = [
    { n: start + 2 * dir, misconception: 'ET_FOR_MEGET' },
    { n: start - dir, misconception: 'FÆRREST_FLEST', feedback: `Vi skulle finde én ${word}. Frøen hopper den anden vej.` },
    { n: start, misconception: 'ET_FOR_MEGET' },
  ]
  const ds = cand.filter((d) => d.n >= 0 && d.n <= max + 1).map((d) => ({ label: String(d.n), speak: ord(d.n), misconception: d.misconception, feedback: d.feedback }))
  const choices = buildChoices(rng, { label: String(right), speak: ord(right) }, ds, 3)
  const line: Visual = { type: 'hopline', min: 0, max, marks: [{ value: start, tone: 'a' }] }
  return {
    activity: 'l-et-mere',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: `Én ${word} end ${start}`,
    speak: `Hvad er én ${word} end ${ord(start)}?`,
    visual: p.level >= 3 ? numeral(start) : line,
    support: p.level >= 3 ? 'abstract' : 'picture',
    response: { kind: 'choice', choices, columns: choices.length },
    proof: { type: 'hopline', min: 0, max, marks: [{ value: start, tone: 'a' }, { value: right, tone: 'ok' }], hop: { from: start, to: right } },
    explanation: `Frøen hopper ét hop ${dir === 1 ? 'til højre' : 'til venstre'}: fra ${ord(start)} til ${ord(right)}.`,
    hints: {
      nudge: dir === 1 ? 'Hvilket tal kommer lige efter?' : 'Hvilket tal kommer lige før?',
      visual: { text: 'Frøen sidder her.', visual: line },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['Frøen sidder på 4.', 'Ét hop til højre er 5.', 'Én mere end 4 er 5.'],
        visual: { type: 'hopline', min: 0, max: 10, marks: [{ value: 4, tone: 'a' }, { value: 5, tone: 'ok' }], hop: { from: 4, to: 5 } },
      },
    },
  }
}

// ───────────────────────── Tiere og enere ─────────────────────────

function twoDigit(rng: Rng, skill: string, level: number): number {
  const r = leoRange(skill, level)
  return rng.int(Math.max(11, r.min), Math.min(99, Math.max(r.max, 20)))
}

export const genBygTal: Generator = (p) => {
  const rng = createRng(p.seed)
  const target = p.skill === 'l6-tieren-foerst' ? (p.level === 1 ? rng.int(2, 9) * 10 + rng.int(1, 9) : twoDigit(rng, p.skill, p.level)) : rng.int(11, 20)
  const rev = reverseDigits(target)
  const showDigits = p.level <= 2
  const mis: { value: ReturnType<typeof q>; misconception: MisconceptionId; feedback?: string }[] = []
  if (target % 10 !== 0 && rev !== target) mis.push({ value: q(rev), misconception: 'CIFFERVENDING', feedback: `Du byggede ${ord(rev)}. Tieren først! ${stort(ord(target))} har ${tierstaenger(Math.floor(target / 10))}.` })
  return {
    activity: 'l-byg-tal',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: `Byg ${target}`,
    speak: `Byg tallet ${ord(target)}. Tieren først! Brug de blå tierstænger og de orange enere.`,
    visual: numeral(target, showDigits),
    support: 'concrete',
    response: { kind: 'build', board: 'tensones', target: q(target), misconceptions: mis },
    proof: tens(target, 'tens'),
    explanation: `${stort(ord(target))} er ${tiereOgEnere(target)}.`,
    hints: {
      nudge: 'Hvor mange blå tierstænger skal du bruge?',
      visual: { text: `Det blå ciffer fortæller, hvor mange tierstænger.`, visual: numeral(target, true) },
      worked: {
        intro: 'Her er et eksempel med femogtyve.',
        steps: ['Femogtyve skrives 25.', 'Tieren først: 2 blå tierstænger.', 'Så 5 orange enere.'],
        visual: tens(25),
      },
    },
  }
}

export const genHvilketTal: Generator = (p) => {
  const rng = createRng(p.seed)
  const target = p.skill === 'l6-tieren-foerst' ? twoDigit(rng, p.skill, p.level) : rng.int(11, 19)
  const t = Math.floor(target / 10)
  const e = target % 10
  const rev = reverseDigits(target)
  const ds = [
    { label: String(rev), speak: ord(rev), misconception: 'CIFFERVENDING' as const },
    { label: String(target + 1), speak: ord(target + 1), misconception: 'ET_FOR_MEGET' as const },
    { label: String(target - 1), speak: ord(target - 1), misconception: 'ET_FOR_MEGET' as const },
    { label: String(t + e), speak: ord(t + e), misconception: 'TI_SOM_ÉN' as const, feedback: 'Hver blå stang er ti – ikke én.' },
  ].filter((d) => Number(d.label) > 0 && Number(d.label) !== target && Number(d.label) <= 100)
  const choices = buildChoices(rng, { label: String(target), speak: ord(target) }, ds, p.level === 1 ? 3 : 4)
  return {
    activity: 'l-hvilket-tal',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: 'Hvilket tal viser klodserne?',
    speak: 'Hvilket tal viser klodserne? Tieren først!',
    visual: tens(target),
    support: 'concrete',
    response: { kind: 'choice', choices, columns: choices.length },
    proof: tens(target, 'tens'),
    explanation: `Der er ${tiereOgEnere(target)}. Det er ${ord(target)}.`,
    hints: {
      nudge: 'Tæl de blå tierstænger først.',
      visual: { text: 'Kig på tierne først.', visual: tens(target, 'tens') },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['3 blå tierstænger er 30.', '4 orange enere er 4.', 'Tilsammen: 34 – fireogtredive.'],
        visual: tens(34),
      },
    },
  }
}

/** Talpar til sammenligning, designet til at fange misforståelser. */
function comparePair(rng: Rng, skill: string, level: number): [number, number, MisconceptionId | null] {
  if (skill === 'l6-tieren-foerst') {
    const kind = level === 1 ? rng.pick(['diffTens', 'reversed'] as const) : rng.pick(['reversed', 'onesTrap', 'sameTens', 'diffTens'] as const)
    if (kind === 'reversed') {
      let a = 0
      while (a === 0 || a % 10 === 0 || a % 11 === 0) a = rng.int(12, 98)
      return [a, reverseDigits(a), 'CIFFERVENDING']
    }
    if (kind === 'onesTrap') {
      // lille tier med store enere mod stor tier med små enere: 29 vs 41
      const t1 = rng.int(1, 7)
      const t2 = rng.int(t1 + 1, 9)
      return [t1 * 10 + rng.int(6, 9), t2 * 10 + rng.int(0, 3), 'ENER_FØRST']
    }
    if (kind === 'sameTens') {
      const t = rng.int(2, 9)
      const [e1, e2] = twoDifferent(rng, 0, 9, 1)
      return [t * 10 + e1, t * 10 + e2, null]
    }
    const [t1, t2] = twoDifferent(rng, 1, 9, 1)
    return [t1 * 10 + rng.int(0, 9), t2 * 10 + rng.int(0, 9), null]
  }
  const r = leoRange(skill, level)
  const [a, b] = twoDifferent(rng, r.min, r.max, Math.max(1, r.minDiff), r.maxDiff)
  return [a, b, null]
}

export const genSammenlignTal: Generator = (p) => {
  const rng = createRng(p.seed)
  const [a, b] = comparePair(rng, p.skill, p.level)
  const ask = p.level >= 3 && rng.chance(0.35) ? 'mindst' : 'stoerst'
  const right = ask === 'stoerst' ? Math.max(a, b) : Math.min(a, b)
  const wrong = ask === 'stoerst' ? Math.min(a, b) : Math.max(a, b)
  const support = supportFor(p.level, 1, 2)
  const mis = compareMis(right, wrong, ask)
  const vis = (n: number): Visual | undefined => (support === 'concrete' ? tens(n) : undefined)
  const choices = buildChoices(
    rng,
    { label: String(right), speak: ord(right), visual: vis(right) },
    [{ label: String(wrong), speak: ord(wrong), visual: vis(wrong), misconception: mis }],
    2,
  )
  const proof: Visual = { type: 'row', items: [tens(a, 'tens'), tens(b, 'tens')], captions: [String(a), String(b)] }
  const ta = Math.floor(a / 10)
  const tb = Math.floor(b / 10)
  const explanation =
    ta !== tb
      ? `Tieren først! ${stort(ord(Math.max(a, b)))} har ${ord(Math.max(ta, tb))} ${Math.max(ta, tb) === 1 ? 'tier' : 'tiere'}, og ${ord(Math.min(a, b))} har ${ord(Math.min(ta, tb))}. Så er ${ord(Math.max(a, b))} størst.`
      : `Tierne er ens. Så kigger vi på enerne: ${ord(Math.max(a, b) % 10)} enere er flere end ${ord(Math.min(a, b) % 10)}.`
  return {
    activity: 'l-sammenlign-tal',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: ask === 'stoerst' ? 'Hvilket tal er størst?' : 'Hvilket tal er mindst?',
    speak: `Hvilket tal er ${ask === 'stoerst' ? 'størst' : 'mindst'}? ${ord(a)} eller ${ord(b)}? Tieren først!`,
    visual: support === 'picture' ? { type: 'row', items: [numeral(a, true), numeral(b, true)] } : support === 'abstract' ? { type: 'row', items: [tens(a), tens(b)] } : undefined,
    support,
    response: { kind: 'choice', choices, columns: 2 },
    proof,
    explanation,
    hints: {
      nudge: 'Tieren først! Hvem har flest blå tierstænger?',
      visual: { text: 'Se tierne side om side.', visual: proof },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['29 og 41.', 'Tieren først: 29 har 2 tiere. 41 har 4 tiere.', '4 tiere er mere end 2 tiere.', 'Så er 41 størst – selvom 9 er mere end 1.'],
        visual: { type: 'row', items: [tens(29, 'tens'), tens(41, 'tens')], captions: ['29', '41'] },
      },
    },
  }
}

export const genTalVender: Generator = (p) => {
  const rng = createRng(p.seed)
  let target = 0
  while (target === 0 || target % 10 === 0 || target % 11 === 0) target = rng.int(12, 98)
  const rev = reverseDigits(target)
  const support = p.level === 1 ? 'concrete' : 'picture'
  const vis = (n: number): Visual | undefined => (support === 'concrete' ? tens(n) : undefined)
  const extra = p.level >= 3 ? [{ label: String(target + 10 > 99 ? target - 10 : target + 10), misconception: 'TI_SOM_ÉN' as const }] : []
  const choices = buildChoices(
    rng,
    { label: String(target), visual: vis(target) },
    [{ label: String(rev), visual: vis(rev), misconception: 'CIFFERVENDING', feedback: `Det er ${ord(rev)}. Tieren først! ${stort(ord(target))} har ${antalTiere(Math.floor(target / 10))}.` }, ...extra],
    3,
  )
  return {
    activity: 'l-tal-vender',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: 'Find tallet, du hører',
    speak: `Find ${ord(target)}. Tieren først!`,
    support,
    response: { kind: 'choice', choices, columns: choices.length },
    proof: { type: 'mirror', a: target, b: rev },
    explanation: `${stort(ord(target))} og ${ord(rev)} har de samme cifre, men de er to helt forskellige tal. ${stort(ord(target))} har ${tierstaenger(Math.floor(target / 10))}.`,
    hints: {
      nudge: `Hvor mange tiere har ${ord(target)}?`,
      visual: { text: `Sådan ser ${ord(target)} ud med klodser.`, visual: tens(target, 'tens') },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['Vi hører "tooghalvfjerds".', 'Halvfjerds er 7 tiere. Det siges sidst, men skrives først.', 'Tieren først: 7, så 2. Tallet er 72.'],
        visual: { type: 'mirror', a: 72, b: 27 },
      },
    },
  }
}

export const genRaekkefolge: Generator = (p) => {
  const rng = createRng(p.seed)
  const n = Math.min(5, p.level + 1) // niveau 2: 3 kort, 3: 4 kort, 4: 5 kort
  // vælg tal hvor ener-sortering giver en anden rækkefølge (fanger ENER_FØRST)
  let vals: number[] = []
  for (let tries = 0; tries < 50; tries++) {
    vals = distinctInts(rng, n, 10, 99)
    const byOnes = [...vals].sort((x, y) => (x % 10) - (y % 10) || x - y)
    const right = [...vals].sort((x, y) => x - y)
    if (byOnes.join() !== right.join() && new Set(vals.map((v) => v % 10)).size === n) break
  }
  const items = vals.map((v, i) => ({ id: `i${i}`, label: String(v), speak: ord(v), value: q(v), visual: p.level <= 2 ? tens(v) : undefined }))
  const byOnes = [...items].sort((x, y) => (Number(x.label) % 10) - (Number(y.label) % 10)).map((i) => i.id)
  return {
    activity: 'l-raekkefolge',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: 'Fra mindst til størst',
    speak: 'Læg tallene i rækkefølge. Tryk på det mindste først. Tieren først!',
    support: p.level <= 2 ? 'concrete' : 'abstract',
    response: { kind: 'order', items, direction: 'asc', misorders: [{ order: byOnes, misconception: 'ENER_FØRST' }] },
    proof: { type: 'row', items: [...vals].sort((x, y) => x - y).map((v) => tens(v, 'tens')), captions: [...vals].sort((x, y) => x - y).map(String) },
    explanation: 'Tieren først! Vi sorterer efter de blå tierstænger. Kun hvis tierne er ens, kigger vi på enerne.',
    hints: {
      nudge: 'Hvilket tal har færrest tiere?',
      visual: { text: 'Se tierne.', visual: { type: 'row', items: vals.map((v) => tens(v, 'tens')), captions: vals.map(String) } },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['Tallene er 52, 19 og 37.', 'Tierne er 5, 1 og 3.', 'Rækkefølgen bliver 19, 37, 52.'],
        visual: { type: 'row', items: [tens(19), tens(37), tens(52)], captions: ['19', '37', '52'] },
      },
    },
  }
}

export const genTiMere: Generator = (p) => {
  const rng = createRng(p.seed)
  const dir: 1 | -1 = p.level >= 3 && rng.chance(0.5) ? -1 : 1
  const start = dir === 1 ? rng.int(11, 89) : rng.int(21, 99)
  const right = start + 10 * dir
  const word = dir === 1 ? 'mere' : 'mindre'
  const ds = [
    { label: String(start + dir), speak: ord(start + dir), misconception: 'TI_SOM_ÉN' as const, feedback: `Det er kun én ${word}. Ti ${word} er en hel blå tierstang.` },
    { label: String(start - 10 * dir), speak: ord(start - 10 * dir), misconception: 'FÆRREST_FLEST' as const },
    { label: String(reverseDigits(right)), speak: ord(reverseDigits(right)), misconception: 'CIFFERVENDING' as const },
  ].filter((d) => Number(d.label) >= 0 && Number(d.label) <= 100)
  const choices = buildChoices(rng, { label: String(right), speak: ord(right) }, ds, 3)
  return {
    activity: 'l-ti-mere',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: `Ti ${word} end ${start}`,
    speak: `Hvad er ti ${word} end ${ord(start)}?`,
    visual: tens(start),
    support: 'concrete',
    response: { kind: 'choice', choices, columns: choices.length },
    proof: { type: 'row', items: [tens(start), tens(right, 'tens')], captions: [String(start), String(right)] },
    explanation: `Ti ${word} er én blå tierstang ${dir === 1 ? 'mere' : 'mindre'}. Enerne er de samme.`,
    hints: {
      nudge: 'Hvad sker der med de blå tierstænger?',
      visual: { text: 'Se tierstængerne.', visual: tens(start, 'tens') },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['Vi har 23: 2 tiere og 3 enere.', 'Ti mere: én tierstang mere.', 'Nu er der 3 tiere og 3 enere: 33.'],
        visual: { type: 'row', items: [tens(23), tens(33, 'tens')], captions: ['23', '33'] },
      },
    },
  }
}

// ───────────────────────── Tegn ─────────────────────────

export const genTegn: Generator = (p) => {
  const rng = createRng(p.seed)
  const r = leoRange('l7-tegn', p.level)
  const equal = rng.chance(p.level >= 3 ? 0.2 : 0.15)
  let a: number
  let b: number
  if (equal) {
    a = rng.int(r.min, r.max)
    b = a
  } else if (p.level >= 3 && rng.chance(0.4)) {
    ;[a, b] = comparePair(rng, 'l6-tieren-foerst', 2)
  } else {
    ;[a, b] = twoDifferent(rng, r.min, r.max, 1)
  }
  const right = a < b ? '<' : a > b ? '>' : '='
  const showSeesaw = p.level === 1 ? 'concrete' : p.level === 2 ? 'picture' : 'abstract'
  const signSpeak = { '<': 'mindre end', '>': 'større end', '=': 'lig med' } as const
  const all = ['<', '=', '>'] as const
  const choices = all.map((s, i) => ({
    id: `c${i}`,
    label: s,
    speak: signSpeak[s],
    correct: s === right,
    misconception: s === right ? undefined : ('STØRST_SYMBOL' as const),
    feedback: s === right ? undefined : s === '=' ? 'Lighedstegnet betyder, at vippen er i balance. Her er den ikke i balance.' : undefined,
  }))
  const seesaw: Visual = { type: 'seesaw', left: a, right: b, showNumbers: true }
  return {
    activity: 'l-tegn',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: `${a}  ?  ${b}`,
    speak: `Hvilket tegn skal stå mellem ${ord(a)} og ${ord(b)}?`,
    visual: showSeesaw === 'abstract' ? { type: 'row', items: [numeral(a), numeral(b)] } : seesaw,
    support: showSeesaw,
    response: { kind: 'choice', choices, columns: 3, signs: true },
    proof: { type: 'seesaw', left: a, right: b, showNumbers: true, sign: right },
    explanation: right === '=' ? 'Vippen er i balance. Så bruger vi lighedstegnet.' : `Den tunge side går ned. Den åbne side af tegnet vender mod det største tal, ${ord(Math.max(a, b))}.`,
    hints: {
      nudge: 'Hvilken side er tungest?',
      visual: { text: 'Se vippen.', visual: seesaw },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['7 og 4 lægges på vippen.', '7 er tungest, så den side går ned.', 'Den åbne side vender mod 7: 7 > 4.'],
        visual: { type: 'seesaw', left: 7, right: 4, showNumbers: true, sign: '>' },
      },
    },
  }
}

// ───────────────────────── Imellem og "passer det?" ─────────────────────────

export const genMellem: Generator = (p) => {
  const rng = createRng(p.seed)
  const max = lineMax(p.skill, p.level)
  const wide = p.level >= 3
  const gap = wide ? rng.int(3, 5) : 2
  const a = rng.int(0, max - gap)
  const b = a + gap
  const right = wide ? rng.int(a + 1, b - 1) : a + 1
  const ds: { label: string; speak: string; misconception: MisconceptionId; feedback: string }[] = []
  const lo = a - (wide ? rng.int(1, 2) : 1)
  const hi = b + (wide ? rng.int(1, 2) : 1)
  ds.push({ label: String(hi), speak: ord(hi), misconception: wide ? 'TALLINJE_RETNING' : 'ET_FOR_MEGET', feedback: `${stort(ord(hi))} bor efter ${ord(b)}. Vi leder efter et tal mellem ${ord(a)} og ${ord(b)}.` })
  if (lo >= 0) ds.push({ label: String(lo), speak: ord(lo), misconception: wide ? 'TALLINJE_RETNING' : 'ET_FOR_MEGET', feedback: `${stort(ord(lo))} bor før ${ord(a)}. Vi leder efter et tal mellem ${ord(a)} og ${ord(b)}.` })
  else ds.push({ label: String(b + 2), speak: ord(b + 2), misconception: 'ET_FOR_MEGET', feedback: `${stort(ord(b + 2))} bor efter ${ord(b)}.` })
  const choices = buildChoices(rng, { label: String(right), speak: ord(right) }, ds, 3)
  const line: Visual = { type: 'hopline', min: 0, max, marks: [{ value: a, tone: 'a' }, { value: b, tone: 'b' }] }
  const track = p.level === 1 ? [a - 1, a, null, b, b + 1].filter((v) => v === null || (v >= 0 && v <= max)) : [a, null, b]
  const ex = a === 4 ? { x: 7, y: 9, m: 8 } : { x: 4, y: 6, m: 5 }
  return {
    activity: 'l-mellem',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: `Hvilket tal bor mellem ${a} og ${b}?`,
    speak: `Hvilket tal bor mellem ${ord(a)} og ${ord(b)}?`,
    ...(wide ? { visual: line, support: 'abstract' as const } : { stimulus: { type: 'track' as const, items: track }, support: 'picture' as const }),
    response: { kind: 'choice', choices, columns: 3 },
    proof: { type: 'hopline', min: 0, max, marks: [{ value: a, tone: 'a' }, { value: right, tone: 'ok', label: String(right) }, { value: b, tone: 'b' }], hop: { from: a, to: right } },
    explanation: wide ? `Tæl fra ${ord(a)}: ${Array.from({ length: gap - 1 }, (_, i) => ord(a + i + 1)).join(', ')}. De tal bor alle sammen mellem ${ord(a)} og ${ord(b)}.` : `${stort(ord(right))} kommer lige efter ${ord(a)} og lige før ${ord(b)}.`,
    hints: {
      nudge: wide ? `Tæl fra ${ord(a)} op til ${ord(b)}. Hvilke tal siger du undervejs?` : `Tæl fra ${ord(a)}. Hvilket tal kommer lige efter?`,
      visual: { text: 'Se de to tal på tallinjen.', visual: line },
      worked: {
        intro: 'Her er et eksempel.',
        steps: [`${ex.x} og ${ex.y} står på talstien.`, `Vi tæller: ${ex.x}, ${ex.m}, ${ex.y}.`, `${ex.m} bor imellem.`],
        visual: { type: 'track', items: [ex.x, ex.m, ex.y] },
      },
    },
  }
}

const SIGN_SAY = { '<': 'er mindre end', '>': 'er større end', '=': 'er lig med' } as const

export const genPasser: Generator = (p) => {
  const rng = createRng(p.seed)
  const r = leoRange('l7-tegn', p.level)
  let a: number
  let b: number
  let trap: MisconceptionId = 'STØRST_SYMBOL'
  if (rng.chance(0.15)) {
    a = rng.int(r.min, r.max)
    b = a
  } else if (p.level >= 3 && rng.chance(0.4)) {
    const [x, y, m] = comparePair(rng, 'l6-tieren-foerst', 2)
    a = x
    b = y
    if (m) trap = m
  } else {
    ;[a, b] = twoDifferent(rng, r.min, r.max, 1)
  }
  const right = a < b ? '<' : a > b ? '>' : '='
  const truthful = rng.chance(0.5)
  let sign: '<' | '>' | '='
  if (truthful) sign = right
  else if (right === '=') sign = rng.pick(['<', '>'] as const)
  else sign = rng.chance(0.75) ? (right === '<' ? '>' : '<') : '='
  const big = Math.max(a, b)
  const whyFalse =
    sign === '='
      ? `${stort(ord(a))} og ${ord(b)} er ikke lige store. Så må der ikke stå lighedstegn.`
      : right === '='
        ? `${stort(ord(a))} og ${ord(b)} er lige store. Så skal der stå lighedstegn.`
        : `Den åbne side skal vende mod det største tal, ${ord(big)}. Her vender den forkert.`
  const choices = [
    { id: 'c0', label: 'Ja', icon: 'ja' as const, speak: 'Ja, det passer', correct: truthful, ...(truthful ? {} : { misconception: trap, feedback: whyFalse }) },
    {
      id: 'c1',
      label: 'Nej',
      icon: 'nej' as const,
      speak: 'Nej, det passer ikke',
      correct: !truthful,
      ...(!truthful ? {} : { misconception: trap, feedback: right === '=' ? 'Det passer! Vippen er i balance.' : `Det passer! Den åbne side vender mod ${ord(big)}, som er størst.` }),
    },
  ]
  const support = p.level === 1 ? 'concrete' : p.level === 2 ? 'picture' : 'abstract'
  const seesaw: Visual = { type: 'seesaw', left: a, right: b, showNumbers: true }
  return {
    activity: 'l-passer',
    skill: p.skill,
    level: p.level,
    seed: p.seed,
    prompt: 'Passer det?',
    speak: `Passer det? ${stort(ord(a))} ${SIGN_SAY[sign]} ${ord(b)}.`,
    stimulus: { type: 'statement', a, sign, b },
    visual: seesaw,
    support,
    response: { kind: 'choice', choices, columns: 2 },
    proof: { type: 'seesaw', left: a, right: b, showNumbers: true, sign: right },
    explanation: truthful
      ? `Ja, det passer: ${ord(a)} ${SIGN_SAY[right]} ${ord(b)}.`
      : `Nej. ${stort(ord(a))} ${SIGN_SAY[right]} ${ord(b)}. Der skal stå ${a} ${right} ${b}.`,
    hints: {
      nudge: right === '=' ? 'Er de to tal lige store?' : 'Hvilket tal er størst? Vender den åbne side mod det?',
      visual: { text: 'Se vippen.', visual: seesaw },
      worked: {
        intro: 'Her er et eksempel.',
        steps: ['Der står 3 > 8.', '8 er størst, men den åbne side vender mod 3.', 'Det passer ikke. Der skal stå 3 < 8.'],
        visual: { type: 'seesaw', left: 3, right: 8, showNumbers: true, sign: '<' },
      },
    },
  }
}
