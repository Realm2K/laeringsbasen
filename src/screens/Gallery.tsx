/**
 * Galleri til layout-kontrol (kun test/udvikling): viser alle aktiviteter på alle niveauer med opgavebillede,
 * svarmuligheder, hjælpe-kort og "Lad os tjekke"-kort – i præcis de samme komponenter som en rigtig runde.
 * Bruges af tests/e2e/layout.spec.ts til at finde ting, der stikker ud af deres kasse.
 * Åbnes med #/galleri?world=smaa-tal (kræver test-krogen eller dev-server).
 */
import { useMemo } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { E2E } from '../e2e'
import { ACTIVITIES } from '../generators/registry'
import type { Task, WorldId } from '../generators/types'
import { SKILLS } from '../skills'
import { useWorldTheme } from '../components/WorldTheme'
import { Visual } from '../components/manip/Visual'
import { CheckCard, HintCard } from '../activities/TaskPlayer'
import { ResponseView } from '../activities/responses'

interface Entry {
  key: string
  task: Task
}

function buildEntries(world: WorldId, only: string | null, seeds: number): Entry[] {
  const out: Entry[] = []
  for (const skill of SKILLS) {
    if (skill.world !== world) continue
    for (const act of skill.activities) {
      if (only && act.id !== only) continue
      const def = ACTIVITIES[act.id]
      if (!def) continue
      for (let level = act.minLevel ?? 1; level <= skill.maxLevel; level++) {
        for (let s = 1; s <= seeds; s++) {
          const seed = s * 7919 + level * 104729
          out.push({ key: `${skill.id}/${act.id}/L${level}/s${s}`, task: def.generator({ seed, level, skill: skill.id }) })
        }
      }
    }
  }
  return out
}

export default function Gallery() {
  const [params] = useSearchParams()
  const world: WorldId = params.get('world') === 'brok-decimal' ? 'brok-decimal' : 'smaa-tal'
  const only = params.get('a')
  const seeds = Math.max(1, Math.min(10, Number(params.get('seeds') ?? 2)))
  const part = params.get('part') ?? 'all'
  useWorldTheme(world)
  const entries = useMemo(() => buildEntries(world, only, seeds), [world, only, seeds])
  if (!E2E && !import.meta.env.DEV) return <Navigate to="/" replace />
  const leo = world === 'smaa-tal'
  const noop = () => {}
  return (
    <div className={`page round round-${world} gallery`}>
      <main className="round-main">
        <h1 className="gal-title">Galleri: {entries.length} opgaver</h1>
        {entries.map(({ key, task }) => (
          <article key={key} className="gal-item" data-key={key}>
            <h2 className="gal-key">{key}</h2>
            <section className={`task task-${task.response.kind}`}>
              {(part === 'all' || part === 'task') && (
                <>
                  <div className="task-head">
                    <div className="bubble">
                      <p className="prompt">{task.prompt}</p>
                    </div>
                  </div>
                  {task.stimulus && (
                    <div className="task-stimulus" data-part="stimulus">
                      <Visual spec={task.stimulus} />
                    </div>
                  )}
                  {task.visual && (
                    <div className={`task-visual support-${task.support}`} data-part="stimulus">
                      <Visual spec={task.visual} interactive={!leo} />
                    </div>
                  )}
                  <div className="task-response" data-part="response">
                    <ResponseView response={task.response} world={world} disabled={false} excluded={[]} onSubmit={noop} />
                  </div>
                </>
              )}
              {(part === 'all' || part === 'hint') && (
                <div data-part="hint">
                  <HintCard level={3} task={task} />
                </div>
              )}
              {(part === 'all' || part === 'proof') && (
                <div data-part="proof">
                  <CheckCard task={task} leo={leo} reveal={false} specific="Her står den specifikke feedback for det valgte svar." onRetry={noop} onNext={noop} />
                </div>
              )}
            </section>
          </article>
        ))}
      </main>
    </div>
  )
}
