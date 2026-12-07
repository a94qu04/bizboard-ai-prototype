import { describe, expect, it } from 'vitest'
import {
  calculateBomAvailability,
  calculateProductStockSummary,
} from '@/core/bomInventoryEngine'
import type {
  ProductCostVault,
  ProductPublic,
  StockReservation,
  WarehouseInventory,
} from '@/types/domain'

const warehouses: WarehouseInventory[] = [
  { id: 'w1', warehouseId: 'wh-hq', warehouseName: '公司總倉', productId: 'p-air', totalOnHand: 30, safetyStock: 10 },
  { id: 'w2', warehouseId: 'wh-momo', warehouseName: 'Momo 寄賣倉', productId: 'p-air', totalOnHand: 20, safetyStock: 5 },
  { id: 'w3', warehouseId: 'wh-hq', warehouseName: '公司總倉', productId: 'p-lutein', totalOnHand: 100, safetyStock: 20 },
]

const reservations: StockReservation[] = [
  {
    id: 'r1',
    productId: 'p-air',
    warehouseId: 'wh-hq',
    warehouseName: '公司總倉',
    salesUserId: 'u-sales-1',
    salesUserName: '王小明',
    customerName: '大華超市',
    quantity: 12,
    expiresAt: '2099-01-01T00:00:00Z',
    createdAt: '2026-12-07T00:00:00Z',
    status: 'active',
  },
  {
    id: 'r2',
    productId: 'p-air',
    warehouseId: 'wh-hq',
    warehouseName: '公司總倉',
    salesUserId: 'u-sales-1',
    salesUserName: '王小明',
    customerName: '過期客戶',
    quantity: 9,
    expiresAt: '2020-01-01T00:00:00Z',
    createdAt: '2020-01-01T00:00:00Z',
    status: 'active',
  },
]

const products: ProductPublic[] = [
  {
    id: 'p-air',
    sku: 'AIR-PRO-01',
    ean: '4710001001001',
    name: '極淨空氣清淨機 Pro',
    category: '健康家電',
    type: 'physical',
    unit: '台',
    listPrice: 14900,
    channelPrices: { momo: 12900 },
    specSummary: 'HEPA13',
    isPriceFrozen: false,
    customPublicValues: {},
    updatedAt: '2026-12-07',
    updatedBy: '林佳穎',
  },
  {
    id: 'p-lutein',
    sku: 'LUT-90-02',
    ean: '4710001001002',
    name: '高濃度葉黃素膠囊',
    category: '保健食品',
    type: 'physical',
    unit: '盒',
    listPrice: 1280,
    channelPrices: { momo: 990 },
    specSummary: '60粒',
    isPriceFrozen: false,
    customPublicValues: {},
    updatedAt: '2026-12-07',
    updatedBy: '林佳穎',
  },
]

const vaultMap: Record<string, ProductCostVault> = {
  'p-air': {
    productId: 'p-air',
    baseCostTwd: 6200,
    minMarginPercent: 28,
    floorPriceTwd: 9800,
    supplierName: 'A廠',
    secretRebateNote: '',
    customSecretValues: {},
  },
  'p-lutein': {
    productId: 'p-lutein',
    baseCostTwd: 320,
    minMarginPercent: 35,
    floorPriceTwd: 680,
    supplierName: 'B廠',
    secretRebateNote: '',
    customSecretValues: {},
  },
}

describe('bomInventoryEngine 多倉庫鎖定庫存與 BOM 短板引擎', () => {
  it('正確計算總現貨、有效業務鎖定與自由可售池，並忽略過期鎖定單', () => {
    const summary = calculateProductStockSummary(
      'p-air',
      warehouses,
      reservations,
      Date.parse('2026-12-07T12:00:00Z')
    )
    expect(summary.totalOnHand).toBe(50)
    expect(summary.totalReserved).toBe(12)
    expect(summary.freeSellablePool).toBe(38)
  })

  it('依子商品短板自動算出 BOM 最大可售組數與組合成本', () => {
    // 1 台清淨機 (自由可售 38) + 2 盒葉黃素 (自由可售 100 -> 可組 50 組)
    // 短板為清淨機 -> 最大可售 38 組，組合成本 = 6200 + 320*2 = 6840
    const bom = calculateBomAvailability(
      [
        { productId: 'p-air', quantity: 1 },
        { productId: 'p-lutein', quantity: 2 },
      ],
      products,
      warehouses,
      reservations,
      vaultMap,
      Date.parse('2026-12-07T12:00:00Z')
    )

    expect(bom.maxBuildableSets).toBe(38)
    expect(bom.bottleneckProductName).toBe('極淨空氣清淨機 Pro')
    expect(bom.combinedCostTwd).toBe(6840)
  })
})
