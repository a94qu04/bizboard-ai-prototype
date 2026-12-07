import type { CustomFieldSchema, ProductPublic } from '@/types/domain'

/**
 * 判斷自定義欄位是否符合 showWhen 條件顯示規則
 */
export function shouldShowCustomField(
  schema: CustomFieldSchema,
  product: Pick<ProductPublic, 'type' | 'category'>
): boolean {
  if (!schema.showWhen) return true
  const { field, equals } = schema.showWhen
  if (field === 'type') return product.type === equals
  if (field === 'category') return product.category === equals
  return true
}

/**
 * 安全計算簡易四則公式（禁止 eval / Function 注入）
 * 支援變數：listPrice, momoPrice, dahuaPrice, b2bPrice, baseCostTwd, floorPriceTwd
 * 例如：`listPrice * 0.88` 或 `momoPrice - baseCostTwd`
 */
export function evaluateSafeFormula(
  formula: string,
  variables: Record<string, number | undefined>
): number | string {
  const trimmed = formula.trim()
  if (!trimmed) return '-'

  // 取代已知變數名稱
  let replaced = trimmed
  let missingSecretVar = false

  replaced = replaced.replace(/[a-zA-Z_][a-zA-Z0-9_]*/g, (token) => {
    if (token in variables) {
      const val = variables[token]
      if (typeof val === 'number' && Number.isFinite(val)) {
        return String(val)
      }
      missingSecretVar = true
      return '0'
    }
    missingSecretVar = true
    return '0'
  })

  if (missingSecretVar) {
    return '🔒 受限'
  }

  // 僅允許數字、小數點、空白與 + - * / ( )
  if (!/^[0-9+\-*/().\s]+$/.test(replaced)) {
    return '公式格式錯誤'
  }

  try {
    const tokens = tokenizeMath(replaced)
    const val = parseExpression(tokens)
    if (!Number.isFinite(val)) return '無法計算'
    return Math.round(val * 100) / 100
  } catch {
    return '公式格式錯誤'
  }
}

function tokenizeMath(expr: string): string[] {
  const regex = /\d+(?:\.\d+)?|[+\-*/()]/g
  return expr.match(regex) ?? []
}

function parseExpression(tokens: string[]): number {
  let pos = 0

  function parseAddSub(): number {
    let left = parseMulDiv()
    while (pos < tokens.length && (tokens[pos] === '+' || tokens[pos] === '-')) {
      const op = tokens[pos++]
      const right = parseMulDiv()
      left = op === '+' ? left + right : left - right
    }
    return left
  }

  function parseMulDiv(): number {
    let left = parseFactor()
    while (pos < tokens.length && (tokens[pos] === '*' || tokens[pos] === '/')) {
      const op = tokens[pos++]
      const right = parseFactor()
      if (op === '/') {
        if (right === 0) return Number.NaN
        left = left / right
      } else {
        left = left * right
      }
    }
    return left
  }

  function parseFactor(): number {
    if (tokens[pos] === '(') {
      pos++
      const val = parseAddSub()
      if (tokens[pos] === ')') pos++
      return val
    }
    if (tokens[pos] === '-') {
      pos++
      return -parseFactor()
    }
    const num = Number(tokens[pos++])
    return num
  }

  return parseAddSub()
}
