import type { ReversePricingInput, ReversePricingResult } from '@/types/domain'

/**
 * 通路費用逆推計價公式引擎
 *
 * 公式說明：
 * 設目標含稅實收為 T (targetNetTwd)，營業稅率為 taxRate（預設 5%），
 * 通路各項扣點總和為 D = 回饋% + 後扣% + 退貨率% + 動態不固定成本%。
 *
 * 未稅目標淨收 = T / (1 + taxRate)
 * 建議未稅售價 = 未稅目標淨收 / (1 - D)
 * 建議含稅售價 = 建議未稅售價 * (1 + taxRate) = T / (1 - D)
 *
 * 亦同步計算實際扣點金額、營業稅額與紅線底價檢核。
 */
export function calculateReversePricing(
  input: ReversePricingInput
): ReversePricingResult {
  const extraSum = input.extraCosts.reduce(
    (acc, item) => acc + (Number.isFinite(item.percent) ? Math.max(0, item.percent) : 0),
    0
  )
  const totalDeductionPercent = round2(
    Math.max(0, input.rebatePercent) +
      Math.max(0, input.backendFeePercent) +
      Math.max(0, input.returnRatePercent) +
      extraSum
  )

  if (input.targetNetTwd <= 0) {
    return {
      totalDeductionPercent,
      suggestedUntaxedPrice: 0,
      suggestedTaxedPrice: 0,
      estimatedDeductionAmount: 0,
      estimatedTaxAmount: 0,
      isValid: false,
      errorMessage: '目標實收金額必須大於 0',
      isBelowFloor: false,
    }
  }

  if (totalDeductionPercent >= 95) {
    return {
      totalDeductionPercent,
      suggestedUntaxedPrice: 0,
      suggestedTaxedPrice: 0,
      estimatedDeductionAmount: 0,
      estimatedTaxAmount: 0,
      isValid: false,
      errorMessage: '通路總扣點比例不可大於或等於 95%',
      isBelowFloor: true,
    }
  }

  const deductionRatio = totalDeductionPercent / 100
  const taxRatio = Math.max(0, input.taxRatePercent) / 100

  const suggestedTaxedPrice = Math.ceil(input.targetNetTwd / (1 - deductionRatio))
  const suggestedUntaxedPrice = round2(suggestedTaxedPrice / (1 + taxRatio))
  const estimatedTaxAmount = round2(suggestedTaxedPrice - suggestedUntaxedPrice)
  const estimatedDeductionAmount = round2(suggestedTaxedPrice * deductionRatio)

  const hasFloor = typeof input.floorPriceTwd === 'number' && input.floorPriceTwd > 0
  const isBelowFloor = hasFloor ? suggestedTaxedPrice < (input.floorPriceTwd as number) : false
  const floorDiffTwd = hasFloor
    ? round2(suggestedTaxedPrice - (input.floorPriceTwd as number))
    : undefined

  return {
    totalDeductionPercent,
    suggestedUntaxedPrice,
    suggestedTaxedPrice,
    estimatedDeductionAmount,
    estimatedTaxAmount,
    isValid: true,
    isBelowFloor,
    floorDiffTwd,
  }
}

/**
 * 計算毛利率 (%)：(售價 - 成本) / 售價 * 100
 */
export function calculateMarginPercent(sellPriceTwd: number, costTwd: number): number {
  if (sellPriceTwd <= 0) return 0
  return round2(((sellPriceTwd - costTwd) / sellPriceTwd) * 100)
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}
