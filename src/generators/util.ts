import type { MisconceptionId } from '../core/misconceptions'
import type { Rng } from '../core/rng'
import type { Choice, Support, Visual } from './types'

export interface ChoiceSpec {
  label: string
  speak?: string
  visual?: Visual
  misconception?: MisconceptionId
  feedback?: string
  icon?: 'ja' | 'nej'
}

/**
 * Byg svarmuligheder: præcis ét korrekt svar, ingen dubletter (på label),
 * distraktorer med misforståelses-tag. Distraktorer med samme label som
 * det korrekte svar eller hinanden smides væk. Blandes med rng.
 */
export function buildChoices(rng: Rng, correct: ChoiceSpec, distractors: ChoiceSpec[], max = 4, keepOrder = false): Choice[] {
  const seen = new Set<string>([keyOf(correct)])
  const ds: ChoiceSpec[] = []
  for (const d of distractors) {
    const k = keyOf(d)
    if (seen.has(k)) continue
    seen.add(k)
    ds.push(d)
    if (ds.length >= max - 1) break
  }
  const all: Choice[] = [
    { id: 'c0', label: correct.label, speak: correct.speak, visual: correct.visual, correct: true, ...(correct.icon ? { icon: correct.icon } : {}) },
    ...ds.map((d, i) => ({
      id: `c${i + 1}`,
      label: d.label,
      speak: d.speak,
      visual: d.visual,
      correct: false,
      misconception: d.misconception,
      feedback: d.feedback,
      ...(d.icon ? { icon: d.icon } : {}),
    })),
  ]
  return keepOrder ? all : rng.shuffle(all)
}

function keyOf(c: ChoiceSpec): string {
  return c.label !== '' ? c.label : JSON.stringify(c.visual ?? null)
}

/** CPA: niveau → støtte. `steps` = antal niveauer pr. trin. */
export function supportFor(level: number, concreteUpTo = 1, pictureUpTo = 2): Support {
  if (level <= concreteUpTo) return 'concrete'
  if (level <= pictureUpTo) return 'picture'
  return 'abstract'
}

/** To forskellige heltal i [min,max] med mindst `minDiff` og højst `maxDiff` imellem. */
export function twoDifferent(rng: Rng, min: number, max: number, minDiff = 1, maxDiff = max - min): [number, number] {
  for (let i = 0; i < 200; i++) {
    const a = rng.int(min, max)
    const b = rng.int(min, max)
    const diff = Math.abs(a - b)
    if (diff >= minDiff && diff <= maxDiff) return [a, b]
  }
  // deterministisk fallback
  const a = min
  return [a, Math.min(max, a + Math.max(1, minDiff))]
}

/** n forskellige heltal i [min,max] */
export function distinctInts(rng: Rng, n: number, min: number, max: number): number[] {
  if (max - min + 1 < n) throw new Error('distinctInts: for lille interval')
  const set = new Set<number>()
  while (set.size < n) set.add(rng.int(min, max))
  return rng.shuffle([...set])
}

export const reverseDigits = (n: number): number => {
  const t = Math.floor(n / 10)
  const e = n % 10
  return e * 10 + t
}
