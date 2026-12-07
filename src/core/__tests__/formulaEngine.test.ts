import { describe, expect, it } from 'vitest'
import {
  evaluateSafeFormula,
  shouldShowCustomField,
} from '@/core/formulaEngine'
import type { CustomFieldSchema } from '@/types/domain'

describe('formulaEngine 動態欄位條件顯示與安全公式引擎', () => {
  it('正確計算四則運算公式', () => {
    const val = evaluateSafeFormula('listPrice * 0.85 - 100', {
      listPrice: 1000,
    })
    expect(val).toBe(750)
  })

  it('若公式參照了未提供的機密變數，應回傳受限提示', () => {
    const val = evaluateSafeFormula('momoPrice - baseCostTwd', {
      momoPrice: 12900,
      baseCostTwd: undefined,
    })
    expect(val).toBe('🔒 受限')
  })

  it('正確判斷 showWhen 條件顯示規則', () => {
    const schema: CustomFieldSchema = {
      id: 'cf-x',
      key: 'cold_chain',
      label: '溫層條件',
      fieldType: 'text',
      isSecret: false,
      targetEntity: 'product',
      showWhen: { field: 'type', equals: 'physical' },
      createdAt: '2026-12-07',
      createdBy: 'u-gm',
    }
    expect(shouldShowCustomField(schema, { type: 'physical', category: '保健食品' })).toBe(true)
    expect(shouldShowCustomField(schema, { type: 'software', category: '企業軟體' })).toBe(false)
  })
})
