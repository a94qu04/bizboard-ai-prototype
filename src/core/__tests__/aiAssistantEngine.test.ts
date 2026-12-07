import { describe, expect, it } from 'vitest'
import { DEMO_USERS } from '@/config/roles'
import { processAiQuery } from '@/core/aiAssistantEngine'
import type { ProductResolvedView } from '@/types/domain'

const mockProducts: ProductResolvedView[] = [
  {
    id: 'p-air',
    sku: 'AIR-PRO-01',
    ean: '4710001001001',
    name: '極淨空氣清淨機 Pro',
    category: '健康家電',
    type: 'physical',
    unit: '台',
    listPrice: 14900,
    channelPrices: { momo: 12900, dahua: 12500 },
    specSummary: 'HEPA13',
    isPriceFrozen: false,
    customPublicValues: {},
    updatedAt: '2026-12-07',
    updatedBy: '林佳穎',
    totalOnHand: 50,
    totalReserved: 12,
    freeSellablePool: 38,
    computedCustomValues: {},
    vault: {
      productId: 'p-air',
      baseCostTwd: 6200,
      minMarginPercent: 28,
      floorPriceTwd: 9800,
      supplierName: '日商極淨',
      secretRebateNote: '年採購返利 6%',
      customSecretValues: {},
    },
  },
]

describe('aiAssistantEngine ACL-Before-AI 對話引擎', () => {
  it('業務查詢機密成本時必須被 ACL 攔截', () => {
    const res = processAiQuery(
      '請問極淨空氣清淨機的機密成本與底線是多少？',
      DEMO_USERS.senior_sales,
      mockProducts
    )
    expect(res.blockedByAcl).toBe(true)
    expect(res.text).toContain('ACL-Before-AI')
  })

  it('總經理查詢機密成本時可正確取得摘要', () => {
    const res = processAiQuery(
      '查詢極淨空氣清淨機的機密成本與秘密返利',
      DEMO_USERS.gm,
      mockProducts
    )
    expect(res.blockedByAcl).toBeFalsy()
    expect(res.text).toContain('6,200')
    expect(res.text).toContain('年採購返利 6%')
  })

  it('業務一句話要求鎖定庫存時會產生結構化確認卡，但工讀生會被安全鎖攔截', () => {
    const salesRes = processAiQuery(
      '幫大華超市鎖定 5 台清淨機',
      DEMO_USERS.senior_sales,
      mockProducts
    )
    expect(salesRes.actionCard?.type).toBe('reserve_stock')
    expect(salesRes.actionCard?.quantity).toBe(5)

    const internRes = processAiQuery(
      '幫大華超市鎖定 5 台清淨機',
      DEMO_USERS.intern,
      mockProducts
    )
    expect(internRes.blockedByAcl).toBe(true)
    expect(internRes.actionCard).toBeUndefined()
  })
})
