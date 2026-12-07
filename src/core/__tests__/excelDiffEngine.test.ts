import { describe, expect, it } from 'vitest'
import { diffPastedPriceTable } from '@/core/excelDiffEngine'
import type { ProductCostVault, ProductPublic } from '@/types/domain'

const products: ProductPublic[] = [
  {
    id: 'p-1',
    sku: 'AIR-PRO-01',
    ean: '4710001',
    name: '極淨空氣清淨機 Pro',
    category: '健康家電',
    type: 'physical',
    unit: '台',
    listPrice: 14900,
    channelPrices: { momo: 12900, dahua: 12500 },
    specSummary: '',
    isPriceFrozen: false,
    customPublicValues: {},
    updatedAt: '2026-12-07',
    updatedBy: 'PM',
  },
  {
    id: 'p-2',
    sku: 'ERP-PRO-04',
    ean: '4710004',
    name: '雲端 ERP 旗艦版',
    category: '企業軟體',
    type: 'software',
    unit: '套',
    listPrice: 120000,
    channelPrices: { momo: 120000, dahua: 115000 },
    specSummary: '',
    isPriceFrozen: true,
    freezeReason: '年度改版調價凍結中',
    customPublicValues: {},
    updatedAt: '2026-12-07',
    updatedBy: 'GM',
  },
]

const vaultMap: Record<string, ProductCostVault> = {
  'p-1': {
    productId: 'p-1',
    baseCostTwd: 6200,
    minMarginPercent: 28,
    floorPriceTwd: 9800,
    supplierName: 'A',
    secretRebateNote: '',
    customSecretValues: {},
  },
}

describe('excelDiffEngine 智慧比對與違規攔截引擎', () => {
  it('能正確分類 新增 / 修改 / 無異動 / 違規攔截（凍結與破底價）', () => {
    const raw = [
      'SKU\t品名\t建議售價\tMomo價\t大華價',
      'AIR-PRO-01\t極淨空氣清淨機 Pro\t14900\t12900\t12500',
      'AIR-PRO-01\t極淨空氣清淨機 Pro\t14900\t11900\t11800',
      'AIR-PRO-01\t極淨空氣清淨機 Pro\t14900\t8500\t12500',
      'ERP-PRO-04\t雲端 ERP 旗艦版\t125000\t125000\t118000',
      'NEW-SKU-99\t新款負離子吹風機\t3980\t3490\t3290',
    ].join('\n')

    const rows = diffPastedPriceTable(raw, products, vaultMap)
    expect(rows).toHaveLength(5)
    expect(rows[0].status).toBe('unchanged')
    expect(rows[1].status).toBe('modified')
    expect(rows[2].status).toBe('violation')
    expect(rows[2].reason).toContain('紅線')
    expect(rows[3].status).toBe('violation')
    expect(rows[3].reason).toContain('凍結')
    expect(rows[4].status).toBe('new')
  })
})
