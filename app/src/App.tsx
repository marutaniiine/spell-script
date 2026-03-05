import { useState, useCallback } from 'react'
import './App.css'
import { useGameState } from './useGameState'
import { CHAPTERS, SPELL_DEFS } from './gameData'
import type { SpellType } from './types'
import { calcMpCost } from './sandbox'

// ====== TitleScreen ======
function TitleScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="title-screen">
      <div className="title-logo">SPELL:SCRIPT</div>
      <div className="title-subtitle">— コードで戦うプログラミングRPG —</div>
      <div className="title-mechanics">
        <h3>▌ ゲームルール</h3>
        <ul>
          <li>コードを書いて呪文を発動</li>
          <li>コード文字数 = 消費MP</li>
          <li>短く書くほどMP節約</li>
          <li>敵の弱点属性で大ダメージ</li>
          <li>5章のストーリーを攻略</li>
        </ul>
      </div>
      <button className="btn-primary" onClick={onStart}>
        ▶ ゲームスタート
      </button>
      <div style={{ color: 'var(--text2)', fontSize: '0.8rem' }}>
        ※ JavaScript の基礎知識が役立ちます
      </div>
    </div>
  )
}

// ====== StoryScreen ======
function StoryScreen({
  chapter,
  page,
  onNext,
}: {
  chapter: number
  page: number
  onNext: () => void
}) {
  const ch = CHAPTERS[chapter]
  return (
    <div className="story-screen">
      <div className="story-box">
        <div className="story-chapter-label">
          {chapter === 0 ? 'PROLOGUE' : `CHAPTER ${chapter}`} / {ch.title}
        </div>
        <div className="story-text">{ch.story[page]}</div>
        <div className="story-progress">
          {ch.story.map((_, i) => (
            <div key={i} className={`story-dot${i === page ? ' active' : ''}`} />
          ))}
        </div>
        <button className="btn-primary" onClick={onNext}>
          {page < ch.story.length - 1 ? '次へ ▶' : '⚔️ バトル開始！'}
        </button>
      </div>
    </div>
  )
}

// ====== BattleScreen ======
function BattleScreen({
  state,
  onCast,
}: {
  state: ReturnType<typeof useGameState>['state']
  onCast: (spell: SpellType, code: string) => void
}) {
  const [selectedSpell, setSelectedSpell] = useState<SpellType>('fire')
  const [code, setCode] = useState('return ')
  const mpCost = calcMpCost(code)
  const canCast = mpCost <= state.playerMp && code.trim().length > 0
  const enemy = state.currentEnemy!
  const chapter = CHAPTERS[state.chapter]

  // 敵のセリフをターン数で変化
  const dialogueIdx = Math.min(
    state.log.length % enemy.dialogue.length,
    enemy.dialogue.length - 1,
  )

  const handleSpellChange = useCallback((spell: SpellType) => {
    setSelectedSpell(spell)
    setCode('return ')
  }, [])

  const handleCast = () => {
    onCast(selectedSpell, code)
  }

  const spell = SPELL_DEFS[selectedSpell]
  const resultClass = () => {
    if (!state.castResult) return ''
    if (!state.castResult.ok) return 'fail'
    if (state.castResult.isImmune) return 'immune'
    if (state.castResult.isCritical) return 'critical'
    return 'ok'
  }

  return (
    <div className="battle-screen">
      {/* ステータスバー */}
      <div className="status-row">
        <div className="status-card">
          <div className="status-label">PLAYER</div>
          <div className="status-name">🧙 術士</div>
          <div className="bar-wrap">
            <div
              className="bar-fill bar-hp"
              style={{ width: `${(state.playerHp / state.playerMaxHp) * 100}%` }}
            />
          </div>
          <div className="bar-nums">HP {state.playerHp} / {state.playerMaxHp}</div>
          <div className="bar-wrap">
            <div
              className="bar-fill bar-mp"
              style={{ width: `${(state.playerMp / state.playerMaxMp) * 100}%` }}
            />
          </div>
          <div className="bar-nums">MP {state.playerMp} / {state.playerMaxMp}</div>
        </div>

        <div className="status-card">
          <div className="status-label">
            {chapter.id === 0 ? 'PROLOGUE' : `CHAPTER ${chapter.id}`} /{' '}
            {state.enemyIndex + 1} of {chapter.enemies.length}
          </div>
          <div className="status-name" style={{ color: 'var(--danger)' }}>{enemy.sprite} {enemy.name}</div>
          <div className="bar-wrap">
            <div
              className="bar-fill bar-enemy"
              style={{ width: `${(enemy.hp / enemy.maxHp) * 100}%` }}
            />
          </div>
          <div className="bar-nums">HP {enemy.hp} / {enemy.maxHp}</div>
        </div>
      </div>

      {/* 敵エリア */}
      <div className="enemy-area">
        <div className="enemy-sprite">{enemy.sprite}</div>
        <div className="enemy-info">
          <div className="enemy-name">{enemy.name}</div>
          <div className="enemy-weakness">弱点: {enemy.weakness_desc}</div>
          <div className="enemy-dialogue">「{enemy.dialogue[dialogueIdx]}」</div>
        </div>
      </div>

      {/* 呪文選択 */}
      <div className="spell-row">
        {state.unlockedSpells.map(s => (
          <button
            key={s}
            className={`spell-btn ${s}${selectedSpell === s ? ' selected' : ''}`}
            onClick={() => handleSpellChange(s)}
          >
            {SPELL_DEFS[s].name}
          </button>
        ))}
      </div>

      {/* 呪文条件 */}
      <div className="spell-condition">
        📜 {spell.conditionLabel}
      </div>

      {/* コードエディタ */}
      <div className="editor-area">
        <div className="editor-header">
          <span>✏️ 呪文コード</span>
          <span style={{ color: mpCost > state.playerMp ? 'var(--danger)' : 'var(--text2)' }}>
            {mpCost} 文字
          </span>
        </div>
        <div className="editor-fn-wrap">
          <div className="editor-fn-line">function cast() {'{'}</div>
          <textarea
            className="code-textarea"
            value={code}
            onChange={e => setCode(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Tab') {
                e.preventDefault()
                const t = e.currentTarget
                const s = t.selectionStart
                const v = t.value
                setCode(v.slice(0, s) + '  ' + v.slice(t.selectionEnd))
                requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 2 })
              }
            }}
            spellCheck={false}
            autoCapitalize="none"
            placeholder="return 42"
          />
          <div className="editor-fn-line">{'}'}</div>
        </div>
        <div className="mp-preview">
          <span className={`mp-cost${mpCost > state.playerMp ? ' over' : ''}`}>
            消費MP: {mpCost}
            {mpCost > state.playerMp ? '  ⚠️ MP不足！' : ''}
          </span>
          <span style={{ color: 'var(--text2)' }}>残りMP: {state.playerMp} (+20/ターン回復)</span>
        </div>
      </div>

      {/* キャストボタン */}
      <button
        className={`cast-btn ${selectedSpell}`}
        onClick={handleCast}
        disabled={!canCast}
      >
        ⚡ キャスト！ — {spell.name}
      </button>

      {/* 呪文結果 */}
      {state.castResult && (
        <div className={`cast-result ${resultClass()}`}>
          {state.castResult.ok ? (
            <>
              <div className="cast-result-line">✅ {state.castResult.message}</div>
              {state.castResult.isImmune && (
                <div className="cast-result-line">🛡️ 無効！この敵には効かない！</div>
              )}
              {!state.castResult.isImmune && state.castResult.damage > 0 && (
                <div className="cast-result-line">
                  {state.castResult.isCritical ? '⚡ クリティカル！' : ''}
                  💥 ダメージ: {state.castResult.damage}
                </div>
              )}
              {state.castResult.heal > 0 && (
                <div className="cast-result-line">💚 回復: {state.castResult.heal}</div>
              )}
              <div className="cast-result-line" style={{ color: 'var(--text2)', fontSize: '0.8rem' }}>
                消費MP: {state.castResult.mpUsed} / 敵の攻撃: -{enemy.attack} HP
              </div>
            </>
          ) : (
            <>
              <div className="cast-result-line">❌ {state.castResult.message}</div>
              <div className="cast-result-line" style={{ color: 'var(--text2)', fontSize: '0.8rem' }}>
                呪文失敗でも敵は攻撃してくる！ 敵の攻撃: -{enemy.attack} HP
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ====== ResultScreen ======
function ResultScreen({
  state,
  onProceed,
}: {
  state: ReturnType<typeof useGameState>['state']
  onProceed: () => void
}) {
  const chapter = CHAPTERS[state.chapter]
  const isChapterClear = state.enemyIndex >= chapter.enemies.length
  const nextChapterIndex = state.chapter + 1
  const isLastChapter = nextChapterIndex >= CHAPTERS.length

  if (isChapterClear && !isLastChapter) {
    const nextCh = CHAPTERS[nextChapterIndex]
    return (
      <div className="overlay-screen" style={{ background: 'radial-gradient(ellipse, #0a2a0a, #0a0a1a)' }}>
        <div className="overlay-title victory">CHAPTER CLEAR!</div>
        <div style={{ fontSize: '3rem' }}>🏆</div>
        <div className="overlay-desc">
          {chapter.title} をクリアした！
        </div>
        <div className="overlay-reward">🎁 {chapter.reward}</div>
        <div style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>
          次のステージ：{nextCh.title}
        </div>
        <button className="btn-primary" onClick={onProceed}>
          次の章へ ▶
        </button>
      </div>
    )
  }

  return (
    <div className="overlay-screen" style={{ background: 'radial-gradient(ellipse, #1a1a00, #0a0a1a)' }}>
      <div className="overlay-title victory" style={{ fontSize: 'clamp(1.5rem, 6vw, 2.5rem)' }}>
        ENEMY DEFEATED! ⚔️
      </div>
      <div style={{ fontSize: '2.5rem' }}>⭐</div>
      <div className="overlay-desc">
        次の敵が現れる...
      </div>
      <button className="btn-primary" onClick={onProceed}>
        次のバトルへ ▶
      </button>
    </div>
  )
}

// ====== GameOverScreen ======
function GameOverScreen({ onReset }: { onReset: () => void }) {
  return (
    <div className="overlay-screen" style={{ background: 'radial-gradient(ellipse, #2a0a0a, #0a0a1a)' }}>
      <div className="overlay-title defeat">GAME OVER</div>
      <div style={{ fontSize: '3rem' }}>💀</div>
      <div className="overlay-desc">
        術士は倒れた...{'\n'}
        しかし、コードの知識は失われない。{'\n'}
        もう一度挑め！
      </div>
      <button className="btn-primary" onClick={onReset}>
        🔄 もう一度挑む
      </button>
    </div>
  )
}

// ====== EndingScreen ======
function EndingScreen({ onReset }: { onReset: () => void }) {
  return (
    <div className="overlay-screen" style={{ background: 'radial-gradient(ellipse, #1a0a3a, #0a0a1a)' }}>
      <div className="overlay-title ending">GAME CLEAR!</div>
      <div style={{ fontSize: '3rem', animation: 'glow-pulse 1s ease infinite alternate' }}>✨</div>
      <div className="overlay-desc">
        ラムダ＝オメガを打ち倒し、世界に平和が戻った！{'\n\n'}
        コード魔法の真の使い手よ、{'\n'}
        あなたはただのプログラマーではない。{'\n'}
        世界を救う術士だ。{'\n\n'}
        「コードは魔法だ。{'\n'} 短く、美しく、力強く。」
      </div>
      <div className="overlay-reward">
        🏆 全5章クリア！お疲れ様でした！
      </div>
      <button className="btn-primary" onClick={onReset}>
        🔄 もう一度プレイ
      </button>
    </div>
  )
}

// ====== App ======
export default function App() {
  const { state, startGame, nextStoryPage, castSpell, proceedAfterResult, resetGame } = useGameState()

  return (
    <>
      {state.phase === 'title' && <TitleScreen onStart={startGame} />}
      {state.phase === 'story' && (
        <StoryScreen
          chapter={state.chapter}
          page={state.storyPage}
          onNext={nextStoryPage}
        />
      )}
      {state.phase === 'battle' && (
        <BattleScreen state={state} onCast={castSpell} />
      )}
      {state.phase === 'result' && (
        <ResultScreen state={state} onProceed={proceedAfterResult} />
      )}
      {state.phase === 'gameover' && <GameOverScreen onReset={resetGame} />}
      {state.phase === 'ending' && <EndingScreen onReset={resetGame} />}
    </>
  )
}
