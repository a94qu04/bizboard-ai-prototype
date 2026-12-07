import { describe, expect, it } from 'vitest'
import {
  calculateMarginPercent,
  calculateReversePricing,
} from '@/core/pricingEngine'

describe('pricingEngine 通路費用逆推計價公式引擎', () => {
  it('能依目標實收 100 元含稅與通路扣點精準反推建議最低含稅售價', () => {
    const res = calculateReversePricing({
      targetNetTwd: 100,
      taxRatePercent: 5,
      rebatePercent: 10,
      backendFeePercent: 5,
      returnRatePercent: 3,
      extraCosts: [{ id: 'e1', label: '廣告分攤', percent: 2 }],
    })

    // 總扣點 = 20%，100 / (1 - 0.2) = 125
    expect(res.isValid).toBe(true)
    expect(res.totalDeductionPercent).toBe(20)
    expect(res.suggestedTaxedPrice).toBe(125)
    expect(res.suggestedUntaxedPrice).toBeCloseTo(119.05, 1)
    expect(res.isBelowFloor).toBe(false)
  })

  it('當建議售價低於底線價時，應觸發紅線攔截標記', () => {
    const res = calculateReversePricing({
      targetNetTwd: 7000,
      taxRatePercent: 5,
      rebatePercent: 12,
      backendFeePercent: 5,
      returnRatePercent: 3,
      extraCosts: [],
      floorPriceTwd: 9800,
    })

    // 7000 / 0.8 = 8750 < 9800
    expect(res.suggestedTaxedPrice).toBe(8750)
    expect(res.isBelowFloor).toBe(true)
    expect(res.floorDiffTwd).toBe(-1050)
  })

  it('當總扣點 >= 95% 時應回傳無效錯誤', () => {
    const res = calculateReversePricing({
      targetNetTwd: 100,
      taxRatePercent: 5,
      rebatePercent: 60,
      backendFeePercent: 40,
      returnRatePercent: 0,
      extraCosts: [],
    })
    expect(res.isValid).toBe(false)
    expect(res.errorMessage).toContain('95%')
  })

  it('能正確計算毛利率', () => {
    expect(calculateMarginPercent(1000, 650)).toBe(35)
    expect(calculateMarginPercent(0, 650)).toBe(0)
  })
})
