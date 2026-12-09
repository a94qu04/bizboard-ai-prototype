import { describe, expect, it } from 'vitest'
import {
  calculateMarginPercent,
  calculateNetRevenueFromPrice,
  calculateReversePricing,
} from '@/core/pricingEngine'

describe('pricingEngine 通路費用逆推計價與正向實收公式引擎', () => {
  it('能依目標實收 100 元含稅與通路扣點精準反推建議最低含稅售價', () => {
    const res = calculateReversePricing({
      targetNetTwd: 100,
      taxRatePercent: 5,
      rebatePercent: 10,
      backendFeePercent: 5,
      returnRatePercent: 3,
      extraCosts: [{ id: 'e1', label: '廣告分攤', percent: 2 }],
    })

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

  it('正向實收試算能正確計算預估實收金額、毛利率與底線紅燈', () => {
    // 售價 13,200、總扣點 15% -> 實收 11,220，成本 7,070 -> 毛利率 36.99%
    const sim = calculateNetRevenueFromPrice(13200, 15, 7070, 11200)
    expect(sim.estimatedNetTwd).toBe(11220)
    expect(sim.marginPercent).toBeCloseTo(36.99, 1)
    expect(sim.isBelowFloor).toBe(false)

    // 低於底線 11,200 時亮紅燈
    const lowSim = calculateNetRevenueFromPrice(10500, 15, 7070, 11200)
    expect(lowSim.isBelowFloor).toBe(true)
  })

  it('能正確計算毛利率', () => {
    expect(calculateMarginPercent(1000, 650)).toBe(35)
    expect(calculateMarginPercent(0, 650)).toBe(0)
  })
})
