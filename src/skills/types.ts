import type { WorldId } from '../generators/types'

export interface SkillActivity {
  id: string
  /** aktiviteten bruges først fra dette niveau */
  minLevel?: number
}

export interface Skill {
  id: string
  world: WorldId
  /** kort titel til barnet */
  title: string
  /** titel/forklaring til mentoren */
  mentorTitle: string
  /** ikon (navn i ikon-sættet) */
  icon: string
  prerequisites: string[]
  activities: SkillActivity[]
  maxLevel: number
  /** modul (Frederik: decimal/broek/bro) */
  module?: 'decimal' | 'broek' | 'bro' | 'leonora'
  /** "Det lærte du i dag" – én sætning til barnet */
  learned: string
  /** valgfri udfordring */
  challenge?: boolean
}

export interface GameDef {
  id: string
  world: WorldId
  title: string
  description: string
  /** færdighed som spillets svar logges på */
  skill: string
  /** låses op når disse færdigheder er "på vej" */
  requires: string[]
  icon: string
}
