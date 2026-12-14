/** Print: A4-opgaveark fra de samme generatorer som på skærmen. Facit på separat side. */
import { useMemo, useState } from 'react'
import { formatQ, formatFraction } from '../../core/format'
import { type Q, toPixelFloat, sub, div, isInt } from '../../core/q'
import { hashSeed } from '../../core/rng'
import { ACTIVITIES } from '../../generators/registry'
import type { Response, Task } from '../../generators/types'
import { Icon } from '../../components/Icon'
import { Visual } from '../../components/manip/Visual'
import { Bar10, Grid100 } from '../../components/manip/fred'
import { TenFrame } from '../../components/manip/leo'
import { SKILLS, SKILLS_BY_ID } from '../../skills'
import { useData } from '../../storage/store'

/** Aktiviteter som ikke giver mening på papir (træk-par mv.) springes over. */
const NOT_ON_PAPER = new Set(['l-parring'])

export function printableActivities(skillId: string): string[] {
  const s = SKILLS_BY_ID[skillId]
  return (s?.activities ?? []).map((a) => a.id).filter((id) => !NOT_ON_PAPER.has(id) && ACTIVITIES[id])
}

export function makeSheet(skillId: string, activity: string | 'blandet', level: number, count: number, seed: number): Task[] {
  const acts = activity === 'blandet' ? printableActivities(skillId) : [activity]
  const out: Task[] = []
  const seen = new Set<string>()
  for (let i = 0; out.length < count && i < count * 8; i++) {
    const act = acts[i % acts.length]!
    const def = ACTIVITIES[act]
    if (!def) continue
    try {
      const t = def.generator({ seed: hashSeed('print', seed, i), level, skill: skillId })
      const k = t.prompt + JSON.stringify(t.response)
      if (seen.has(k)) continue
      seen.add(k)
      out.push(t)
    } catch {
      /* spring over */
    }
  }
  return out
}

const LETTERS = 'ABCDEFGH'

function fmt(v: Q, fr?: boolean): string {
  return fr && !isInt(v) ? formatFraction(v) : formatQ(v)
}

function PaperLine({ r }: { r: Extract<Response, { kind: 'numberline' }> }) {
  const W = 600
  const pad = 24
  const span = sub(r.max, r.min)
  const n = Math.round(toPixelFloat(div(span, r.step)))
  const ticks = Array.from({ length: n + 1 }, (_, i) => i)
  const X = (i: number): number => pad + (i / n) * (W - 2 * pad)
  return (
    <svg viewBox={`0 0 ${W} 70`} className="paper-line" role="img" aria-label="Tallinje">
      <line x1={pad} x2={W - pad} y1={30} y2={30} stroke="currentColor" strokeWidth={2} />
      {ticks.map((i) => {
        const lab = i % r.labelEvery === 0 || i === n
        return (
          <g key={i}>
            <line x1={X(i)} x2={X(i)} y1={lab ? 20 : 24} y2={lab ? 40 : 36} stroke="currentColor" strokeWidth={lab ? 2 : 1} />
          </g>
        )
      })}
      {ticks
        .filter((i) => i % r.labelEvery === 0 || i === n)
        .map((i) => {
          const value = addSteps(r.min, r.step, i)
          return (
            <text key={`t${i}`} x={X(i)} y={60} textAnchor="middle" fontSize={14}>
              {fmt(value, r.fractionLabels)}
            </text>
          )
        })}
    </svg>
  )
}

function addSteps(min: Q, step: Q, i: number): Q {
  // min + i·step uden floats
  const n = min.n * step.d + i * step.n * min.d
  const d = min.d * step.d
  const g = gcd(Math.abs(n), d)
  return { n: n / g, d: d / g }
}
function gcd(a: number, b: number): number {
  return b === 0 ? a || 1 : gcd(b, a % b)
}

function AnswerArea({ t }: { t: Task }) {
  const r = t.response
  switch (r.kind) {
    case 'choice':
      return (
        <ol className="paper-choices" type="A">
          {r.choices.map((c, i) => (
            <li key={c.id}>
              <span className="paper-box" aria-hidden="true" />
              <span className="paper-letter">{LETTERS[i]}</span>
              {c.visual && (
                <span className="paper-choice-viz">
                  <Visual spec={c.visual} />
                </span>
              )}
              {c.label && <span className="paper-choice-label">{c.label}</span>}
            </li>
          ))}
        </ol>
      )
    case 'order':
      return (
        <>
          <div className="paper-order">
            {r.items.map((it) => (
              <span key={it.id} className="paper-chip">
                {it.visual ? <Visual spec={it.visual} /> : it.label}
              </span>
            ))}
          </div>
          <p className="paper-write">
            {r.direction === 'asc' ? 'Mindst' : 'Størst'} → {r.items.map(() => '______').join('  ')}
          </p>
        </>
      )
    case 'numberline':
      return (
        <>
          <PaperLine r={r} />
          <p className="paper-hint">Tegn en pil.</p>
        </>
      )
    case 'input':
      return (
        <p className="paper-write">
          {r.prefix ?? 'Svar:'} ____________ {r.unit ?? ''}
        </p>
      )
    case 'shade':
      return r.grid === 'grid100' ? <Grid100 filled={0} caption={false} /> : r.grid === 'bar10' ? <Bar10 filled={0} /> : <TenFrame count={0} />
    case 'build':
      return <p className="paper-write">{r.board === 'tensones' ? 'Tegn tiere og enere:' : 'Skriv tallet:'} ____________</p>
    case 'pairing':
      return <p className="paper-write">Tegn streger, så de står i par. Ring om dem, der er {r.ask === 'flest' ? 'flest' : 'færrest'} af.</p>
  }
}

function answerText(t: Task): string {
  const r = t.response
  switch (r.kind) {
    case 'choice': {
      const i = r.choices.findIndex((c) => c.correct)
      const c = r.choices[i]!
      return `${LETTERS[i]}${c.label ? ` (${c.label})` : ''}`
    }
    case 'order': {
      const s = [...r.items].sort((a, b) => {
        const x = a.value.n * b.value.d - b.value.n * a.value.d
        return r.direction === 'asc' ? x : -x
      })
      return s.map((i) => i.label).join(r.direction === 'asc' ? ' < ' : ' > ')
    }
    case 'numberline':
      return fmt(r.target, r.fractionLabels)
    case 'input':
      return `${formatQ(r.answer)}${r.unit ? ` ${r.unit}` : ''}`
    case 'shade':
      return `${r.target} felter farvet`
    case 'build':
      return formatQ(r.target)
    case 'pairing':
      return r.a === r.b ? 'Lige mange' : (r.ask === 'flest') === r.a > r.b ? 'Den første gruppe' : 'Den anden gruppe'
  }
}

export function PrintSheets() {
  const profiles = useData((d) => d.profiles)
  const [skillId, setSkillId] = useState(SKILLS[0]!.id)
  const [activity, setActivity] = useState<string>('blandet')
  const [level, setLevel] = useState(1)
  const [count, setCount] = useState(8)
  const [seed, setSeed] = useState(() => Date.now() % 100000)
  const [name, setName] = useState('')
  const [colors, setColors] = useState(true)
  const skill = SKILLS_BY_ID[skillId]!
  const acts = printableActivities(skillId)
  const tasks = useMemo(() => makeSheet(skillId, activity, level, count, seed), [skillId, activity, level, count, seed])
  const today = new Date().toLocaleDateString('da-DK', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <>
      <div className="no-print">
        <h1>Print opgaveark</h1>
        <p className="muted">Arket bruger de samme opgavetyper som på skærmen. Facit kommer på sin egen side.</p>
        <div className="card print-form">
          <div className="field">
            <label htmlFor="pr-skill">Bane / færdighed</label>
            <select id="pr-skill" className="input" value={skillId} onChange={(e) => { setSkillId(e.target.value); setActivity('blandet'); setLevel(1) }}>
              <optgroup label="Hvem er størst?">
                {SKILLS.filter((s) => s.world === 'smaa-tal').map((s) => (
                  <option key={s.id} value={s.id}>{s.mentorTitle}</option>
                ))}
              </optgroup>
              <optgroup label="Brøk- og decimalbasen">
                {SKILLS.filter((s) => s.world === 'brok-decimal').map((s) => (
                  <option key={s.id} value={s.id}>{s.mentorTitle}</option>
                ))}
              </optgroup>
            </select>
          </div>
          <div className="field">
            <label htmlFor="pr-act">Opgavetype</label>
            <select id="pr-act" className="input" value={activity} onChange={(e) => setActivity(e.target.value)}>
              <option value="blandet">Blandet</option>
              {acts.map((a) => (
                <option key={a} value={a}>{ACTIVITIES[a]!.title}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="pr-level">Niveau (1 = lettest)</label>
            <select id="pr-level" className="input" value={level} onChange={(e) => setLevel(Number(e.target.value))}>
              {Array.from({ length: skill.maxLevel }, (_, i) => i + 1).map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="pr-count">Antal opgaver</label>
            <select id="pr-count" className="input" value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[4, 6, 8, 10, 12].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="pr-name">Navn på arket (valgfrit)</label>
            <input id="pr-name" className="input" list="pr-names" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tomt = skrivelinje" />
            <datalist id="pr-names">
              {profiles.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
          </div>
          <label className="switch-row">
            <input type="checkbox" checked={colors} onChange={(e) => setColors(e.target.checked)} /> Print farver og baggrunde
          </label>
          <div className="btn-row">
            <button type="button" className="btn btn-soft" onClick={() => setSeed((s) => s + 1)}>
              <Icon name="retry" /> Nyt ark
            </button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              <Icon name="print" /> Print
            </button>
          </div>
        </div>
        <h2>Forhåndsvisning</h2>
      </div>
      <div className={`print-root${colors ? ' with-colors' : ' no-colors'}`} data-world={skill.world}>
        <section className="sheet">
          <header className="sheet-head">
            <div>
              <h1 className="sheet-title">{skill.mentorTitle}</h1>
              <p className="sheet-sub">
                {activity === 'blandet' ? 'Blandede opgaver' : ACTIVITIES[activity]!.title} · niveau {level}
              </p>
            </div>
            <div className="sheet-meta">
              <span>Navn: {name || '__________________'}</span>
              <span>Dato: {today}</span>
            </div>
          </header>
          <ol className="sheet-tasks">
            {tasks.map((t, i) => (
              <li key={i} className="sheet-task">
                <p className="sheet-prompt">{t.prompt}</p>
                {t.visual && (
                  <div className="sheet-viz">
                    <Visual spec={t.visual} />
                  </div>
                )}
                <AnswerArea t={t} />
              </li>
            ))}
          </ol>
          <footer className="sheet-foot">Læringsbasen · ark nr. {seed}</footer>
        </section>
        <section className="sheet facit">
          <header className="sheet-head">
            <h1 className="sheet-title">Facit – {skill.mentorTitle}</h1>
            <span className="sheet-sub">Ark nr. {seed}</span>
          </header>
          <ol className="facit-list">
            {tasks.map((t, i) => (
              <li key={i}>
                <strong>{answerText(t)}</strong>
                <span className="facit-why"> – {t.explanation}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  )
}
