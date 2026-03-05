import { useState, useCallback } from 'react'
import type { GameState, SpellType, CastResult } from './types'
import { CHAPTERS, SPELL_DEFS } from './gameData'
import { execCode, calcMpCost } from './sandbox'

const INITIAL_STATE: GameState = {
  phase: 'title',
  chapter: 0,
  enemyIndex: 0,
  playerHp: 100,
  playerMaxHp: 100,
  playerMp: 100,
  playerMaxMp: 100,
  currentEnemy: null,
  storyPage: 0,
  log: [],
  unlockedSpells: ['fire'],
  castResult: null,
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v))
}

export function useGameState() {
  const [state, setState] = useState<GameState>(INITIAL_STATE)

  const startGame = useCallback(() => {
    const chapter = CHAPTERS[0]
    setState({
      ...INITIAL_STATE,
      phase: 'story',
      chapter: 0,
      currentEnemy: chapter.enemies[0],
      enemyIndex: 0,
      storyPage: 0,
    })
  }, [])

  const nextStoryPage = useCallback(() => {
    setState(prev => {
      const chapter = CHAPTERS[prev.chapter]
      if (prev.storyPage < chapter.story.length - 1) {
        return { ...prev, storyPage: prev.storyPage + 1 }
      }
      // ストーリー終了→バトルへ
      return {
        ...prev,
        phase: 'battle',
        currentEnemy: { ...chapter.enemies[prev.enemyIndex] },
        castResult: null,
      }
    })
  }, [])

  const castSpell = useCallback((spellType: SpellType, code: string) => {
    setState(prev => {
      if (!prev.currentEnemy) return prev

      const mpCost = calcMpCost(code)
      if (mpCost > prev.playerMp) {
        const failResult: CastResult = {
          ok: false,
          returnValue: null,
          damage: 0,
          heal: 0,
          mpUsed: mpCost,
          message: `MPが足りません！（必要: ${mpCost} / 残り: ${prev.playerMp}）`,
          isCritical: false,
          isImmune: false,
        }
        return { ...prev, castResult: failResult }
      }

      const execResult = execCode(code)
      if (!execResult.ok) {
        const failResult: CastResult = {
          ok: false,
          returnValue: null,
          damage: 0,
          heal: 0,
          mpUsed: mpCost,
          message: `実行エラー: ${execResult.error}`,
          isCritical: false,
          isImmune: false,
        }
        return { ...prev, castResult: failResult }
      }

      const spell = SPELL_DEFS[spellType]
      const validation = spell.validate(execResult.value)

      let newMp = prev.playerMp - mpCost
      let newEnemyHp = prev.currentEnemy.hp
      let newPlayerHp = prev.playerHp
      let damage = 0
      let heal = 0
      let isImmune = false
      let isCritical = false

      if (!validation.ok) {
        const failResult: CastResult = {
          ok: false,
          returnValue: execResult.value,
          damage: 0,
          heal: 0,
          mpUsed: mpCost,
          message: validation.message,
          isCritical: false,
          isImmune: false,
        }
        // 呪文失敗でも敵は攻撃してくる
        newPlayerHp = clamp(prev.playerHp - prev.currentEnemy.attack, 0, prev.playerMaxHp)
        const updatedEnemy = { ...prev.currentEnemy, hp: newEnemyHp }
        return {
          ...prev,
          playerHp: newPlayerHp,
          playerMp: newMp,
          currentEnemy: updatedEnemy,
          castResult: failResult,
          phase: newPlayerHp <= 0 ? 'gameover' : 'battle',
        }
      }

      // 呪文成功
      if (prev.currentEnemy.immunities.includes(spellType)) {
        isImmune = true
        damage = 0
      } else {
        damage = spell.calcDamage(execResult.value, prev.currentEnemy)
        isCritical = damage >= 80
      }

      heal = spell.calcHeal ? spell.calcHeal(execResult.value) : 0
      newEnemyHp = clamp(prev.currentEnemy.hp - damage, 0, prev.currentEnemy.maxHp)
      newPlayerHp = clamp(prev.playerHp + heal, 0, prev.playerMaxHp)

      // 敵の攻撃（ヒール/シールド以外）
      const isDefensive = spellType === 'heal' || spellType === 'shield'
      if (!isDefensive) {
        newPlayerHp = clamp(newPlayerHp - prev.currentEnemy.attack, 0, prev.playerMaxHp)
      }

      const castResult: CastResult = {
        ok: true,
        returnValue: execResult.value,
        damage,
        heal,
        mpUsed: mpCost,
        message: validation.message,
        isCritical,
        isImmune,
      }

      const updatedEnemy = { ...prev.currentEnemy, hp: newEnemyHp }

      // MP自然回復（ターンごとに20回復）
      newMp = clamp(newMp + 20, 0, prev.playerMaxMp)

      // 敵を倒したか？
      if (newEnemyHp <= 0) {
        const chapter = CHAPTERS[prev.chapter]
        const nextEnemyIndex = prev.enemyIndex + 1

        if (nextEnemyIndex < chapter.enemies.length) {
          // 次の敵へ
          return {
            ...prev,
            playerHp: newPlayerHp,
            playerMp: newMp,
            currentEnemy: { ...chapter.enemies[nextEnemyIndex] },
            enemyIndex: nextEnemyIndex,
            castResult,
            phase: 'result',
          }
        } else {
          // 章クリア
          const nextChapter = prev.chapter + 1
          if (nextChapter >= CHAPTERS.length) {
            return {
              ...prev,
              playerHp: newPlayerHp,
              playerMp: newMp,
              currentEnemy: updatedEnemy,
              castResult,
              phase: 'ending',
            }
          }
          const newSpells = [...prev.unlockedSpells]
          CHAPTERS[nextChapter].spellsUnlocked.forEach(s => {
            if (!newSpells.includes(s)) newSpells.push(s)
          })
          return {
            ...prev,
            playerHp: clamp(newPlayerHp + 30, 0, prev.playerMaxHp), // 章クリアで30回復
            playerMp: clamp(newMp + 50, 0, prev.playerMaxMp),       // MP50回復
            currentEnemy: updatedEnemy,
            castResult,
            phase: 'result',
            enemyIndex: chapter.enemies.length, // 章クリアマーカー（enemies.lengthを超える）
            unlockedSpells: newSpells,
          }
        }
      }

      // プレイヤー死亡？
      if (newPlayerHp <= 0) {
        return {
          ...prev,
          playerHp: 0,
          playerMp: newMp,
          currentEnemy: updatedEnemy,
          castResult,
          phase: 'gameover',
        }
      }

      return {
        ...prev,
        playerHp: newPlayerHp,
        playerMp: newMp,
        currentEnemy: updatedEnemy,
        castResult,
      }
    })
  }, [])

  const proceedAfterResult = useCallback(() => {
    setState(prev => {
      const chapter = CHAPTERS[prev.chapter]

      // まだ同章に敵がいる場合（enemyIndex < enemies.length）
      if (prev.enemyIndex < chapter.enemies.length) {
        return { ...prev, phase: 'battle', castResult: null }
      }

      // 章クリア → 次の章のストーリーへ
      const nextChapter = prev.chapter + 1
      if (nextChapter >= CHAPTERS.length) {
        return { ...prev, phase: 'ending' }
      }
      return {
        ...prev,
        phase: 'story',
        chapter: nextChapter,
        enemyIndex: 0,
        storyPage: 0,
        currentEnemy: CHAPTERS[nextChapter].enemies[0],
        castResult: null,
      }
    })
  }, [])

  const resetGame = useCallback(() => {
    setState(INITIAL_STATE)
  }, [])

  return { state, startGame, nextStoryPage, castSpell, proceedAfterResult, resetGame }
}
