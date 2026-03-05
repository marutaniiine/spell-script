/**
 * コード実行サンドボックス
 * new Function() を使い、危険なグローバルへのアクセスを遮断する
 */

const SAFE_MATH = Math
const SAFE_ARRAY = Array
const SAFE_STRING = String
const SAFE_NUMBER = Number
const SAFE_OBJECT = Object
const SAFE_JSON = JSON
const SAFE_PARSEINT = parseInt
const SAFE_PARSEFLOAT = parseFloat
const SAFE_ISNAN = isNaN
const SAFE_ISFINITE = isFinite

export interface ExecResult {
  ok: boolean
  value: unknown
  error: string | null
  timeMs: number
}

export function execCode(code: string): ExecResult {
  const start = Date.now()
  try {
    // 危険パターンの事前チェック
    const dangerous = [
      /fetch\s*\(/, /XMLHttpRequest/, /import\s*\(/, /require\s*\(/,
      /document\s*\./, /window\s*\./, /globalThis/, /process\s*\./,
      /eval\s*\(/, /Function\s*\(/, /\bself\b/, /\btop\b/,
      /localStorage/, /sessionStorage/, /indexedDB/, /WebSocket/,
      /__proto__/, /constructor\s*\[/, /prototype\s*\[/,
    ]
    for (const re of dangerous) {
      if (re.test(code)) {
        return { ok: false, value: null, error: '危険なコードが検出されました！', timeMs: 0 }
      }
    }

    const fn = new Function(
      'Math', 'Array', 'String', 'Number', 'Object', 'JSON',
      'parseInt', 'parseFloat', 'isNaN', 'isFinite',
      // 危険グローバルをすべて undefined に上書き
      'fetch', 'XMLHttpRequest', 'document', 'window',
      'globalThis', 'process', 'self', 'top',
      'localStorage', 'sessionStorage', 'indexedDB',
      `"use strict";
      try {
        ${code}
      } catch(e) {
        throw e;
      }`,
    )

    const result = fn(
      SAFE_MATH, SAFE_ARRAY, SAFE_STRING, SAFE_NUMBER, SAFE_OBJECT, SAFE_JSON,
      SAFE_PARSEINT, SAFE_PARSEFLOAT, SAFE_ISNAN, SAFE_ISFINITE,
      undefined, undefined, undefined, undefined,
      undefined, undefined, undefined, undefined,
      undefined, undefined, undefined,
    )

    const timeMs = Date.now() - start
    if (timeMs > 1000) {
      return { ok: false, value: null, error: 'タイムアウト（1秒超過）！無限ループかも', timeMs }
    }

    return { ok: true, value: result, error: null, timeMs }
  } catch (e) {
    return {
      ok: false,
      value: null,
      error: e instanceof Error ? e.message : String(e),
      timeMs: Date.now() - start,
    }
  }
}

/** コードの実効文字数（空白・改行を除いた文字数） */
export function calcMpCost(code: string): number {
  return code.replace(/\s/g, '').length
}
