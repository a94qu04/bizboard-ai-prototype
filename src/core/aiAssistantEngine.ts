import { canAccessVault } from '@/core/aclFilter'
import { calculateReversePricing } from '@/core/pricingEngine'
import type {
  ProductResolvedView,
  RoleId,
  UserProfile,
} from '@/types/domain'

export interface AiActionCard {
  type: 'reserve_stock'
  title: string
  productId: string
  productName: string
  warehouseId: string
  warehouseName: string
  quantity: number
  customerName: string
  hours: number
}

export interface AiResponsePayload {
  text: string
  blockedByAcl?: boolean
  actionCard?: AiActionCard
}

/**
 * ACL-Before-AI 自然語言指令解析引擎
 * 嚴格依照當前角色權限過濾資料，絕不向無權限者洩漏 finance_vault 機密成本、毛利底線或秘密返利。
 */
export function processAiQuery(
  query: string,
  user: UserProfile,
  resolvedProducts: ProductResolvedView[]
): AiResponsePayload {
  const q = query.trim()
  const lower = q.toLowerCase()
  const hasVaultAccess = canAccessVault(user.role)

  // 1. 機密成本 / 毛利底線 / 秘密返利攔截 (ACL-Before-AI)
  const asksSecret =
    /成本|底價|底線|毛利|返利|進貨價|供應商|finance_vault|秘密/.test(q)

  if (asksSecret && !hasVaultAccess) {
    return {
      blockedByAcl: true,
      text: `🔒 權限攔截（ACL-Before-AI）：您目前的角色為「${user.roleLabel}」，依據公司雙 Schema 資安隔離規範，無法查閱 finance_vault 機密成本、毛利紅線或供應商秘密返利。如需特批底價，請提交調價簽核給主管或 PM。`,
    }
  }

  // 2. 一句話草擬鎖定庫存確認卡（例如：「幫大華超市鎖定 5 台清淨機」）
  if (/鎖定|保留|預留/.test(q)) {
    const qtyMatch = q.match(/(\d+)\s*(台|盒|組|套|個)?/)
    const qty = qtyMatch ? Math.max(1, Number(qtyMatch[1])) : 5
    const targetProduct =
      resolvedProducts.find(
        (p) =>
          q.includes(p.name) ||
          (q.includes('清淨機') && p.sku === 'AIR-PRO-01') ||
          (q.includes('葉黃素') && p.sku === 'LUT-90-02') ||
          (q.includes('禮盒') && p.sku === 'BOM-CNY-05')
      ) ?? resolvedProducts[0]

    const customerMatch = q.match(/(大華超市|Momo|momo|PChome|蝦皮|康是美)/)
    const customerName = customerMatch ? customerMatch[1] : '大華超市'

    if (user.role === 'intern') {
      return {
        blockedByAcl: true,
        text: '🛡️ 實習生安全鎖攔截：工讀生角色禁止建立庫存鎖定單，請改由資深業務或主管代為操作。',
      }
    }

    return {
      text: `已為您草擬庫存鎖定確認卡：將從「公司總倉」為【${customerName}】鎖定「${targetProduct.name}」共 ${qty} ${targetProduct.unit}（目前自由可售池：${targetProduct.freeSellablePool} ${targetProduct.unit}）。請確認下方卡片無誤後點擊「確認送出」。`,
      actionCard: {
        type: 'reserve_stock',
        title: '庫存保留鎖定確認卡',
        productId: targetProduct.id,
        productName: targetProduct.name,
        warehouseId: 'wh-hq',
        warehouseName: '公司總倉',
        quantity: qty,
        customerName,
        hours: 48,
      },
    }
  }

  // 3. 通路逆推計價試算（例如：「目標實收 100 元，回饋 10%，後扣 5% 逆推售價」）
  if (/逆推|反推|試算|實收/.test(q)) {
    const targetMatch = q.match(/(?:實收|目標)\s*(\d+)/)
    const targetNet = targetMatch ? Number(targetMatch[1]) : 100
    const rebateMatch = q.match(/回饋\s*(\d+(?:\.\d+)?)\s*%?/)
    const backendMatch = q.match(/後扣\s*(\d+(?:\.\d+)?)\s*%?/)
    const returnMatch = q.match(/退貨\s*(\d+(?:\.\d+)?)\s*%?/)

    const rebate = rebateMatch ? Number(rebateMatch[1]) : 10
    const backend = backendMatch ? Number(backendMatch[1]) : 5
    const ret = returnMatch ? Number(returnMatch[1]) : 3

    const calc = calculateReversePricing({
      targetNetTwd: targetNet,
      taxRatePercent: 5,
      rebatePercent: rebate,
      backendFeePercent: backend,
      returnRatePercent: ret,
      extraCosts: [],
    })

    return {
      text: [
        `📊 通路費用逆推試算結果：`,
        `• 目標含稅實收：NT$ ${targetNet.toLocaleString()}`,
        `• 通路總扣點：${calc.totalDeductionPercent}%（回饋 ${rebate}% + 後扣 ${backend}% + 退貨 ${ret}%）`,
        `• 建議最低含稅售價：NT$ ${calc.suggestedTaxedPrice.toLocaleString()}（未稅約 NT$ ${calc.suggestedUntaxedPrice.toLocaleString()}）`,
        `• 預估通路扣除金額：NT$ ${calc.estimatedDeductionAmount.toLocaleString()}`,
      ].join('\n'),
    }
  }

  // 4. 具權限者查詢機密成本 / 返利
  if (asksSecret && hasVaultAccess) {
    const lines = resolvedProducts
      .filter((p) => p.vault)
      .slice(0, 4)
      .map(
        (p) =>
          `• ${p.name}（${p.sku}）：成本 NT$ ${p.vault!.baseCostTwd.toLocaleString()}｜底線價 NT$ ${p.vault!.floorPriceTwd.toLocaleString()}｜秘密返利：${p.vault!.secretRebateNote}`
      )
    return {
      text: `🔓 [finance_vault 機密摘要 - 僅限 ${user.roleLabel} 查閱]\n${lines.join('\n')}\n\n（本次查詢已自動寫入機密查閱稽核日誌）`,
    }
  }

  // 5. 查詢庫存 / BOM 組合包 / 價格
  if (/庫存|可售|禮盒|bom|清淨機|葉黃素|價格|報價/.test(lower)) {
    const matched = resolvedProducts.filter(
      (p) =>
        q.includes(p.name) ||
        (q.includes('清淨機') && p.sku === 'AIR-PRO-01') ||
        (q.includes('葉黃素') && p.sku === 'LUT-90-02') ||
        (q.includes('禮盒') && p.sku === 'BOM-CNY-05') ||
        (q.includes('顧問') && p.sku === 'SRV-ADV-03') ||
        (q.includes('ERP') && p.sku === 'ERP-PRO-04')
    )
    const list = matched.length > 0 ? matched : resolvedProducts
    const lines = list.map((p) => {
      const stockInfo =
        p.type === 'bom_bundle'
          ? `BOM 最大可售 ${p.bomMaxBuildableSets ?? 0} 組（短板：${p.bomBottleneckName ?? '-'}）`
          : p.type === 'physical'
          ? `總現貨 ${p.totalOnHand}｜業務鎖定 ${p.totalReserved}｜自由可售 ${p.freeSellablePool} ${p.unit}`
          : '數位/服務型無實體庫存限制'
      const frozenTag = p.isPriceFrozen ? ' [❄️已凍結]' : ''
      return `• ${p.name}（${p.sku}）${frozenTag}\n  牌價 NT$ ${p.listPrice.toLocaleString()}｜Momo NT$ ${(p.channelPrices.momo ?? p.listPrice).toLocaleString()}｜大華 NT$ ${(p.channelPrices.dahua ?? p.listPrice).toLocaleString()}\n  庫存：${stockInfo}`
    })
    return {
      text: `📦 即時商品與庫存查詢結果：\n${lines.join('\n')}`,
    }
  }

  // 預設指引
  return {
    text: `您好 ${user.name}（${user.roleLabel}）！您可以直接問我：\n1. 「查詢目前所有商品庫存與大華春節禮盒可售組數」\n2. 「目標實收 100 元，回饋 10%，後扣 5% 逆推售價」\n3. 「幫大華超市鎖定 5 台清淨機」\n4. 「查詢極淨空氣清淨機的機密成本與秘密返利」（測試權限隔離）`,
  }
}

export function getRoleQuickPrompts(role: RoleId): string[] {
  const base = [
    '查詢大華春節健康禮盒最大可售組數與庫存',
    '目標實收 100 元，回饋 10%，後扣 5% 逆推售價',
    '幫大華超市鎖定 5 台清淨機',
    '查詢極淨空氣清淨機的機密成本與秘密返利',
  ]
  if (role === 'gm' || role === 'pm' || role === 'purchasing') {
    return base
  }
  return base
}
