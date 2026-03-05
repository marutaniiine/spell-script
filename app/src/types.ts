export type SpellType = 'fire' | 'ice' | 'thunder' | 'heal' | 'shield' | 'ultima'

export interface SpellSlot {
  type: SpellType
  name: string
  description: string
  conditionLabel: string
  validate: (val: unknown) => { ok: boolean; message: string }
  calcDamage: (val: unknown, enemy: Enemy) => number
  calcHeal?: (val: unknown) => number
}

export interface Enemy {
  id: string
  name: string
  hp: number
  maxHp: number
  attack: number
  weaknesses: SpellType[]
  immunities: SpellType[]
  sprite: string      // emoji
  dialogue: string[]  // 戦闘セリフ
  weakness_desc: string
}

export interface Chapter {
  id: number
  title: string
  story: string[]     // ストーリーテキスト（複数ページ）
  enemies: Enemy[]
  reward: string
  spellsUnlocked: SpellType[]
}

export type Phase = 'title' | 'story' | 'battle' | 'result' | 'gameover' | 'ending'

export interface GameState {
  phase: Phase
  chapter: number
  enemyIndex: number
  playerHp: number
  playerMaxHp: number
  playerMp: number
  playerMaxMp: number
  currentEnemy: Enemy | null
  storyPage: number
  log: BattleLog[]
  unlockedSpells: SpellType[]
  castResult: CastResult | null
}

export interface BattleLog {
  turn: number
  codeLen: number
  mpUsed: number
  result: string
  damage: number
  heal: number
  enemyAttack: number
  playerHpAfter: number
  enemyHpAfter: number
}

export interface CastResult {
  ok: boolean
  returnValue: unknown
  damage: number
  heal: number
  mpUsed: number
  message: string
  isCritical: boolean
  isImmune: boolean
}
