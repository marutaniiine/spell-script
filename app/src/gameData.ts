import type { Chapter, Enemy, SpellSlot } from './types'

// ---- ユーティリティ ----
function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false
  return true
}

function isPalindrome(s: string): boolean {
  return s === s.split('').reverse().join('')
}

function fibonacci(n: number): number {
  if (n <= 1) return n
  let a = 0, b = 1
  for (let i = 2; i <= n; i++) { [a, b] = [b, a + b] }
  return b
}

const FIB_SET = new Set(Array.from({ length: 25 }, (_, i) => fibonacci(i)))

// ---- 呪文定義 ----
export const SPELL_DEFS: Record<string, SpellSlot> = {
  fire: {
    type: 'fire',
    name: '🔥 ファイア',
    description: '正の数を返してダメージを与える基本呪文',
    conditionLabel: '正の数値 (number > 0) を返せ',
    validate(val) {
      if (typeof val !== 'number' || isNaN(val) || val <= 0)
        return { ok: false, message: '正の数値ではありません！' }
      return { ok: true, message: `${val} — 炎が燃え上がる！` }
    },
    calcDamage(val, enemy) {
      const v = val as number
      const base = Math.min(Math.floor(v), 50)
      const weak = enemy.weaknesses.includes('fire') ? 2 : 1
      return base * weak
    },
  },
  ice: {
    type: 'ice',
    name: '❄️ アイス',
    description: '配列を返して敵を凍らせる（配列の長さ × 8 ダメージ）',
    conditionLabel: '配列 (Array) を返せ。長さが長いほど強力',
    validate(val) {
      if (!Array.isArray(val))
        return { ok: false, message: '配列ではありません！' }
      if (val.length === 0)
        return { ok: false, message: '空の配列は無効です！' }
      return { ok: true, message: `長さ ${val.length} の配列 — 氷柱が降り注ぐ！` }
    },
    calcDamage(val, enemy) {
      const arr = val as unknown[]
      const weak = enemy.weaknesses.includes('ice') ? 2 : 1
      const immune = enemy.immunities.includes('ice') ? 0 : 1
      return arr.length * 8 * weak * immune
    },
  },
  thunder: {
    type: 'thunder',
    name: '⚡ サンダー',
    description: '素数を返すと強力なダメージ。大きな素数ほど効果大',
    conditionLabel: '素数 (prime number) を返せ',
    validate(val) {
      if (typeof val !== 'number' || !isPrime(val))
        return { ok: false, message: `${val} は素数ではありません！` }
      return { ok: true, message: `${val} — 素数確認！雷が炸裂する！` }
    },
    calcDamage(val, enemy) {
      const v = val as number
      const weak = enemy.weaknesses.includes('thunder') ? 2 : 1
      const immune = enemy.immunities.includes('thunder') ? 0 : 1
      const base = v >= 100 ? 80 : v >= 10 ? 50 : 30
      return base * weak * immune
    },
  },
  heal: {
    type: 'heal',
    name: '💚 ヒール',
    description: '文字列を返してHPを回復（文字列の長さ × 5 回復）',
    conditionLabel: '文字列 (string) を返せ。長いほど回復量大',
    validate(val) {
      if (typeof val !== 'string')
        return { ok: false, message: '文字列ではありません！' }
      if (val.length === 0)
        return { ok: false, message: '空文字は無効です！' }
      return { ok: true, message: `"${val.slice(0, 20)}" — 回復の光！` }
    },
    calcDamage() { return 0 },
    calcHeal(val) {
      return Math.min((val as string).length * 5, 60)
    },
  },
  shield: {
    type: 'shield',
    name: '🛡️ シールド',
    description: '回文文字列を返すと次の敵の攻撃を無効化',
    conditionLabel: '回文文字列 (palindrome) を返せ (例: "racecar", "abcba")',
    validate(val) {
      if (typeof val !== 'string' || val.length < 2)
        return { ok: false, message: '長さ2以上の文字列が必要です！' }
      if (!isPalindrome(val))
        return { ok: false, message: `"${val}" は回文ではありません！` }
      return { ok: true, message: `"${val}" — 完璧な回文！魔法の盾が展開！` }
    },
    calcDamage(val, enemy) {
      const s = val as string
      const weak = enemy.weaknesses.includes('shield') ? 2 : 1
      return s.length * 5 * weak
    },
  },
  ultima: {
    type: 'ultima',
    name: '✨ ウルティマ',
    description: 'フィボナッチ数を返すと全力の大魔法（ボス戦用）',
    conditionLabel: 'フィボナッチ数列の数 (0,1,1,2,3,5,8,13...) を返せ',
    validate(val) {
      if (typeof val !== 'number' || !FIB_SET.has(val))
        return { ok: false, message: `${val} はフィボナッチ数ではありません！` }
      return { ok: true, message: `${val} — フィボナッチ確認！大魔法発動！` }
    },
    calcDamage(val, enemy) {
      const v = val as number
      const weak = enemy.weaknesses.includes('ultima') ? 2 : 1
      const base = v >= 100 ? 120 : v >= 10 ? 80 : 50
      return base * weak
    },
  },
}

// ---- 敵データ ----
const makeEnemy = (e: Omit<Enemy, 'maxHp'> & { hp: number }): Enemy => ({
  ...e,
  maxHp: e.hp,
})

export const CHAPTERS: Chapter[] = [
  // --- プロローグ ---
  {
    id: 0,
    title: 'プロローグ：コード魔法学院',
    story: [
      '遥か昔、この世界では魔法は「コード」として記されていた。\n\nコードを書く者は「術士」と呼ばれ、世界の均衡を保っていた。',
      'あなたはコード魔法学院に入学したばかりの新米術士。\n\n指導教官のメルラン先生が言う：\n「まず基本を学びなさい。return文で値を返すだけでよい」',
      '「ファイアの呪文は return 正の数 で発動する。\nコードが短いほど消費MPが少なくて済む。\n小賢しい術士になるのじゃよ！」\n\n——いよいよ修行が始まる。',
    ],
    enemies: [
      makeEnemy({
        id: 'training-dummy',
        name: '訓練用ゴーレム',
        hp: 60,
        attack: 5,
        weaknesses: ['fire'],
        immunities: [],
        sprite: '🪨',
        weakness_desc: '何でも効く（訓練用）',
        dialogue: ['ガコン...（動作確認中）', 'ガコン...（ダメージ受信）', 'ガコン...（停止）'],
      }),
    ],
    reward: 'アイス呪文を習得！',
    spellsUnlocked: ['fire'],
  },

  // --- 第1章 ---
  {
    id: 1,
    title: '第1章：変数の森',
    story: [
      '学院を出ると、目の前に「変数の森」が広がっていた。\n\n不気味な気配がする。森の生き物たちがコードに侵食されているらしい。',
      '先輩術士のアルゴが警告する：\n「この先のスライムはどんな数値でもダメージになる。\nただし——コードが長くなるほどMPを消費するぞ」',
      '「考えろ。return 1 は6文字で6MP消費。\nreturn 999 は10文字で10MP消費だ。\n戦略的に！」',
    ],
    enemies: [
      makeEnemy({
        id: 'slime',
        name: 'コードスライム',
        hp: 80,
        attack: 10,
        weaknesses: ['fire', 'thunder'],
        immunities: [],
        sprite: '🟢',
        weakness_desc: '炎と雷に弱い',
        dialogue: ['ぷるぷる...', 'あつい...', 'とける...'],
      }),
      makeEnemy({
        id: 'bug-bat',
        name: 'バグコウモリ',
        hp: 100,
        attack: 15,
        weaknesses: ['ice'],
        immunities: ['fire'],
        sprite: '🦇',
        weakness_desc: '氷に弱い。炎は無効',
        dialogue: ['キキキ！', 'バグバグバグ！', '……エラー……'],
      }),
    ],
    reward: 'サンダー呪文を習得！',
    spellsUnlocked: ['ice'],
  },

  // --- 第2章 ---
  {
    id: 2,
    title: '第2章：ループの塔',
    story: [
      '変数の森を抜けると、天を衝く「ループの塔」が現れた。\n\n無限ループに囚われた術士たちの亡霊が彷徨っているという。',
      'アルゴが続ける：\n「ここの敵は配列呪文が効く。\n[1,2,3] なら長さ3——つまり3×8=24ダメージだ」',
      '「Array.from({length:10},(_,i)=>i) で長さ10の配列が作れる。\nでも文字数が多い...どうする？」\n\n「[...Array(10)] ならどうじゃ？短いぞ」',
    ],
    enemies: [
      makeEnemy({
        id: 'loop-ghost',
        name: 'ループゴースト',
        hp: 140,
        attack: 18,
        weaknesses: ['ice'],
        immunities: ['fire'],
        sprite: '👻',
        weakness_desc: '配列(氷)に弱い。炎無効',
        dialogue: ['ループ...ループ...', 'for(;;)...', '...break...'],
      }),
      makeEnemy({
        id: 'null-pointer',
        name: 'ヌルポインタ魔人',
        hp: 160,
        attack: 22,
        weaknesses: ['thunder', 'ice'],
        immunities: [],
        sprite: '🕳️',
        weakness_desc: '雷と氷に弱い',
        dialogue: ['null...', 'undefined...', 'TypeError!'],
      }),
    ],
    reward: 'ヒール呪文を習得！',
    spellsUnlocked: ['thunder'],
  },

  // --- 第3章 ---
  {
    id: 3,
    title: '第3章：素数の地下迷宮',
    story: [
      'ループの塔を制覇したあなたは、地下深くへと潜った。\n\n「素数の地下迷宮」——数学の神が支配する禁断の地。',
      '謎の声が響く：\n「素数のみが通過を許される。偶数の術士は跳ね返されるがよい！」\n\n偶数の攻撃を弾く強敵が待ち受けている。',
      'ヒント：isPrime判定に while ループを使うと文字数が増える。\n「返す素数の値は何でもよい。101 でも 97 でも」\n「一番短く書けるのは...？」',
    ],
    enemies: [
      makeEnemy({
        id: 'even-knight',
        name: '偶数騎士',
        hp: 200,
        attack: 25,
        weaknesses: ['thunder'],
        immunities: ['fire', 'ice'],
        sprite: '⚔️',
        weakness_desc: '素数(雷)のみ有効！炎・氷は完全無効',
        dialogue: ['偶数などで傷つかぬ！', '素数か...ぐっ！', 'まさか...素数術士か...'],
      }),
      makeEnemy({
        id: 'prime-golem',
        name: '素数ゴーレム',
        hp: 240,
        attack: 28,
        weaknesses: ['thunder', 'heal'],
        immunities: ['ice'],
        sprite: '💠',
        weakness_desc: '素数と回復魔法に弱い。氷無効',
        dialogue: ['2,3,5,7,11...', '素数エネルギー充填中...', 'オーバーフロー...'],
      }),
    ],
    reward: 'シールド呪文を習得！',
    spellsUnlocked: ['heal'],
  },

  // --- 第4章 ---
  {
    id: 4,
    title: '第4章：文字列の神殿',
    story: [
      '素数の迷宮を突破したあなたを待っていたのは「文字列の神殿」。\n\n古代の術士たちが言葉の魔法を封じ込めたとされる聖地。',
      '神殿の守護者が言う：\n「回文こそが宇宙の真理。\n"abcba" — 前から読んでも後ろから読んでも同じ。\nそれが完全なる均衡だ」',
      '「racecar, level, madam, noon...\n短い回文ほどMPを節約できる。\nだが長い回文ほどダメージが高い——選べ」',
    ],
    enemies: [
      makeEnemy({
        id: 'regex-witch',
        name: '正規表現魔女',
        hp: 280,
        attack: 30,
        weaknesses: ['shield', 'heal'],
        immunities: ['thunder'],
        sprite: '🧙‍♀️',
        weakness_desc: '回文(シールド)と回復に弱い。雷無効',
        dialogue: ['/[a-z]+/gi...', 'match!match!match!', '...undefined is not a function...'],
      }),
      makeEnemy({
        id: 'string-sphinx',
        name: '文字列スフィンクス',
        hp: 300,
        attack: 32,
        weaknesses: ['shield', 'ice'],
        immunities: ['fire', 'thunder'],
        sprite: '🦁',
        weakness_desc: '回文と配列に弱い。炎・雷無効',
        dialogue: ['我が謎を解いてみよ！', '...ぐ、回文か！', '完敗...文字列の達人よ...'],
      }),
    ],
    reward: 'ウルティマ呪文を習得！ラスボスへの扉が開く',
    spellsUnlocked: ['shield'],
  },

  // --- 第5章 ---
  {
    id: 5,
    title: '第5章：無限再帰の城',
    story: [
      'ついに辿り着いた「無限再帰の城」。\n\n世界の終わりを告げる暗黒術士「ラムダ＝オメガ」がここに潜む。',
      'アルゴが震える声で言う：\n「奴は無限再帰の力で世界を書き換えようとしている。\nスタックオーバーフローで現実が崩壊する前に止めなければ！」',
      '「フィボナッチ数が奴の弱点。\n0,1,1,2,3,5,8,13,21,34,55,89...\n大きなフィボナッチ数ほど強力だ。\n——最後の戦いに備えよ！」',
    ],
    enemies: [
      makeEnemy({
        id: 'recursion-demon',
        name: '再帰悪魔',
        hp: 350,
        attack: 35,
        weaknesses: ['ultima', 'thunder'],
        immunities: ['fire', 'ice'],
        sprite: '👹',
        weakness_desc: 'フィボナッチ数(ウルティマ)と雷に弱い。炎・氷無効',
        dialogue: ['f(n)=f(n-1)+f(n-2)...', 'Maximum call stack exceeded!', '...ぐ、フィボナッチ...！'],
      }),
      makeEnemy({
        id: 'lambda-omega',
        name: 'ラムダ＝オメガ',
        hp: 500,
        attack: 40,
        weaknesses: ['ultima'],
        immunities: ['fire', 'ice', 'thunder', 'shield'],
        sprite: '🌑',
        weakness_desc: '【ラスボス】フィボナッチ数のみ有効！他は全て無効',
        dialogue: [
          '貴様がこの城に辿り着いたとは...驚いた',
          'フィボナッチ...？そんな古典的な数列で私を倒せると思っているのか！',
          'ぐっ...これは...1,1,2,3,5...黄金比の力...！',
          '馬鹿な...私が...スタックオーバーフロー...を...起こす...など...',
        ],
      }),
    ],
    reward: '【GAME CLEAR】世界に平和が戻った！',
    spellsUnlocked: ['ultima'],
  },
]
