import type {
  BomComponent,
  ProductCostVault,
  ProductPublic,
  StockReservation,
  WarehouseInventory,
} from '@/types/domain'

export interface StockSummary {
  totalOnHand: number
  totalReserved: number
  freeSellablePool: number
}

/**
 * 計算單一商品跨倉庫的「總現貨、有效業務鎖定總數、自由可售池」
 * 僅計算 status === 'active' 且尚未過期的鎖定單
 */
export function calculateProductStockSummary(
  productId: string,
  warehouses: WarehouseInventory[],
  reservations: StockReservation[],
  nowMs: number = Date.now()
): StockSummary {
  const totalOnHand = warehouses
    .filter((w) => w.productId === productId)
    .reduce((sum, w) => sum + Math.max(0, w.totalOnHand), 0)

  const totalReserved = reservations
    .filter((r) => {
      if (r.productId !== productId || r.status !== 'active') return false
      const exp = Date.parse(r.expiresAt)
      return Number.isNaN(exp) ? true : exp > nowMs
    })
    .reduce((sum, r) => sum + Math.max(0, r.quantity), 0)

  const freeSellablePool = Math.max(0, totalOnHand - totalReserved)

  return {
    totalOnHand,
    totalReserved,
    freeSellablePool,
  }
}

export interface BomCalculationResult {
  maxBuildableSets: number
  bottleneckProductId?: string
  bottleneckProductName?: string
  combinedCostTwd?: number
}

/**
 * 跨供應商 BOM 組合包試算：
 * 依子商品「自由可售池」除以每組需求量取最小值（短板效應）
 */
export function calculateBomAvailability(
  components: BomComponent[],
  products: ProductPublic[],
  warehouses: WarehouseInventory[],
  reservations: StockReservation[],
  vaultMap?: Record<string, ProductCostVault>,
  nowMs: number = Date.now()
): BomCalculationResult {
  if (!components || components.length === 0) {
    return { maxBuildableSets: 0 }
  }

  let maxSets = Number.POSITIVE_INFINITY
  let bottleneckId: string | undefined
  let bottleneckName: string | undefined
  let combinedCost = 0
  let hasAllCosts = Boolean(vaultMap)

  for (const comp of components) {
    if (comp.quantity <= 0) continue
    const summary = calculateProductStockSummary(
      comp.productId,
      warehouses,
      reservations,
      nowMs
    )
    const possibleSets = Math.floor(summary.freeSellablePool / comp.quantity)
    const prod = products.find((p) => p.id === comp.productId)

    if (possibleSets < maxSets) {
      maxSets = possibleSets
      bottleneckId = comp.productId
      bottleneckName = prod?.name ?? comp.productId
    }

    if (vaultMap && vaultMap[comp.productId]) {
      combinedCost += vaultMap[comp.productId].baseCostTwd * comp.quantity
    } else {
      hasAllCosts = false
    }
  }

  return {
    maxBuildableSets: Number.isFinite(maxSets) ? maxSets : 0,
    bottleneckProductId: bottleneckId,
    bottleneckProductName: bottleneckName,
    combinedCostTwd: hasAllCosts ? Math.round(combinedCost) : undefined,
  }
}
