import type { ProductCostVault, ProductPublic } from '@/types/domain'

export type DiffStatus = 'new' | 'modified' | 'unchanged' | 'violation'

export interface ExcelDiffRow {
  lineNumber: number
  sku: string
  name: string
  listPrice: number
  momoPrice: number
  dahuaPrice: number
  status: DiffStatus
  reason: string
  existingProductId?: string
  oldListPrice?: number
  oldMomoPrice?: number
  oldDahuaPrice?: number
}

/**
 * 解析使用者從 Excel 複製貼上的 TSV / CSV 文字，並與現有商品主檔比對
 * 格式：SKU <Tab或逗號> 品名 <Tab或逗號> 建議售價 <Tab或逗號> Momo價 <Tab或逗號> 大華價
 */
export function diffPastedPriceTable(
  rawText: string,
  existingProducts: ProductPublic[],
  vaultMap?: Record<string, ProductCostVault>
): ExcelDiffRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  const results: ExcelDiffRow[] = []

  lines.forEach((line, idx) => {
    // 跳過標題列
    if (idx === 0 && /sku|品號|商品名稱|建議售價/i.test(line)) {
      return
    }

    const cols = line.includes('\t')
      ? line.split('\t').map((c) => c.trim())
      : line.split(',').map((c) => c.trim())

    const sku = cols[0] ?? ''
    const name = cols[1] ?? ''
    const listPrice = Number((cols[2] ?? '').replace(/[,$]/g, ''))
    const momoPrice = Number((cols[3] ?? '').replace(/[,$]/g, ''))
    const dahuaPrice = Number((cols[4] ?? '').replace(/[,$]/g, ''))

    if (!sku || !name || Number.isNaN(listPrice) || listPrice <= 0) {
      results.push({
        lineNumber: idx + 1,
        sku: sku || '(空白)',
        name: name || '(格式錯誤)',
        listPrice: Number.isNaN(listPrice) ? 0 : listPrice,
        momoPrice: Number.isNaN(momoPrice) ? 0 : momoPrice,
        dahuaPrice: Number.isNaN(dahuaPrice) ? 0 : dahuaPrice,
        status: 'violation',
        reason: '欄位缺漏或建議售價非有效正數',
      })
      return
    }

    const existing = existingProducts.find(
      (p) => p.sku.toLowerCase() === sku.toLowerCase()
    )

    if (!existing) {
      results.push({
        lineNumber: idx + 1,
        sku,
        name,
        listPrice,
        momoPrice: Number.isNaN(momoPrice) ? listPrice : momoPrice,
        dahuaPrice: Number.isNaN(dahuaPrice) ? listPrice : dahuaPrice,
        status: 'new',
        reason: '主檔無此 SKU，將建立新商品草稿',
      })
      return
    }

    const normalizedMomo = Number.isNaN(momoPrice)
      ? existing.channelPrices.momo ?? listPrice
      : momoPrice
    const normalizedDahua = Number.isNaN(dahuaPrice)
      ? existing.channelPrices.dahua ?? listPrice
      : dahuaPrice

    // 違規攔截 1：商品已緊急凍結報價
    if (existing.isPriceFrozen) {
      results.push({
        lineNumber: idx + 1,
        sku,
        name: existing.name,
        listPrice,
        momoPrice: normalizedMomo,
        dahuaPrice: normalizedDahua,
        status: 'violation',
        reason: `商品已緊急凍結報價（${existing.freezeReason ?? '主管鎖定'}）`,
        existingProductId: existing.id,
        oldListPrice: existing.listPrice,
        oldMomoPrice: existing.channelPrices.momo,
        oldDahuaPrice: existing.channelPrices.dahua,
      })
      return
    }

    // 違規攔截 2：若可檢核底線價（即使不揭露底線數字，系統層仍執行紅線攔截）
    const vault = vaultMap?.[existing.id]
    if (vault) {
      const minIncoming = Math.min(listPrice, normalizedMomo, normalizedDahua)
      if (minIncoming < vault.floorPriceTwd) {
        results.push({
          lineNumber: idx + 1,
          sku,
          name: existing.name,
          listPrice,
          momoPrice: normalizedMomo,
          dahuaPrice: normalizedDahua,
          status: 'violation',
          reason: '報價觸發公司毛利紅線底價，系統自動攔截（需送主管特批）',
          existingProductId: existing.id,
          oldListPrice: existing.listPrice,
          oldMomoPrice: existing.channelPrices.momo,
          oldDahuaPrice: existing.channelPrices.dahua,
        })
        return
      }
    }

    const changed =
      existing.listPrice !== listPrice ||
      (existing.channelPrices.momo ?? 0) !== normalizedMomo ||
      (existing.channelPrices.dahua ?? 0) !== normalizedDahua

    results.push({
      lineNumber: idx + 1,
      sku,
      name: existing.name,
      listPrice,
      momoPrice: normalizedMomo,
      dahuaPrice: normalizedDahua,
      status: changed ? 'modified' : 'unchanged',
      reason: changed ? '偵測到牌價或通路價異動' : '價格與現行主檔完全一致',
      existingProductId: existing.id,
      oldListPrice: existing.listPrice,
      oldMomoPrice: existing.channelPrices.momo,
      oldDahuaPrice: existing.channelPrices.dahua,
    })
  })

  return results
}
