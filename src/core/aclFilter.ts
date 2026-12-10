import { ROLE_PERMISSIONS } from '@/config/roles'
import type {
  CustomerAccount,
  CustomFieldSchema,
  ProductCostVault,
  RoleId,
} from '@/types/domain'

const FRONT_LINE_SALES_ROLES: RoleId[] = [
  'senior_sales',
  'sales_specialist',
  'channel_sales',
]

/**
 * 判斷指定角色是否具備檢視全部合作通路的權限
 * 總經理、產品經理、採購、業務經理（及支援角色）可檢視全部通路；
 * 一般前線業務（資深業務、業務專員、通路業務）僅能檢視自己負責/管轄的通路
 */
export function canViewAllChannels(role: RoleId): boolean {
  return !FRONT_LINE_SALES_ROLES.includes(role)
}

/**
 * 依使用者職級與管轄權限過濾可見的合作通路 / 客戶清單
 */
export function filterAccessibleCustomers(
  customers: CustomerAccount[],
  role: RoleId,
  userId: string
): CustomerAccount[] {
  if (canViewAllChannels(role)) {
    return customers
  }
  return customers.filter((c) => c.ownerId === userId)
}

/**
 * 判斷指定角色是否具備 finance_vault 機密保險庫存取權限
 */
export function canAccessVault(role: RoleId): boolean {
  return ROLE_PERMISSIONS[role]?.canAccessFinanceVault === true
}

/**
 * 判斷指定角色是否具備管理「公司置頂公告」（新增/編輯/刪除/置頂）之權限
 * 僅總經理（GM）、業務經理（Sales Manager）與產品經理（PM）可管理公告
 */
export function canManageAnnouncements(role: RoleId): boolean {
  return ROLE_PERMISSIONS[role]?.canManageAnnouncements === true
}

/**
 * 判斷指定使用者與角色是否可讀取單一自定義欄位
 */
export function canReadCustomField(
  schema: CustomFieldSchema,
  role: RoleId,
  userId: string
): boolean {
  if (!schema.isSecret) return true
  if (canAccessVault(role)) return true
  if (schema.allowedUserIds && schema.allowedUserIds.includes(userId)) {
    return true
  }
  return false
}

/**
 * ACL-Before-UI / ACL-Before-AI：在資料層過濾欄位定義清單
 */
export function filterVisibleFieldSchemas(
  schemas: CustomFieldSchema[],
  role: RoleId,
  userId: string
): CustomFieldSchema[] {
  return schemas.filter((s) => canReadCustomField(s, role, userId))
}

/**
 * ACL-Before-UI / ACL-Before-AI：於資料層過濾商品機密成本區
 * 無權限者直接回傳 undefined，絕不將機密物件傳遞給前端元件或 AI Context
 */
export function filterProductVaultRecord(
  vaultRecord: ProductCostVault | undefined,
  role: RoleId,
  userId: string,
  schemas: CustomFieldSchema[]
): ProductCostVault | undefined {
  if (!vaultRecord) return undefined
  if (!canAccessVault(role)) {
    // 檢查是否有白名單允許的單一機密客製欄位
    const allowedSecretKeys = schemas
      .filter((s) => s.isSecret && s.allowedUserIds?.includes(userId))
      .map((s) => s.key)
    if (allowedSecretKeys.length === 0) {
      return undefined
    }
    const filteredCustom: Record<string, string | number> = {}
    for (const k of allowedSecretKeys) {
      if (k in vaultRecord.customSecretValues) {
        filteredCustom[k] = vaultRecord.customSecretValues[k]
      }
    }
    return {
      productId: vaultRecord.productId,
      baseCostTwd: 0,
      minMarginPercent: 0,
      floorPriceTwd: 0,
      supplierName: '[已遮蔽]',
      secretRebateNote: '[無權限存取]',
      customSecretValues: filteredCustom,
    }
  }
  return {
    ...vaultRecord,
    customSecretValues: { ...vaultRecord.customSecretValues },
  }
}
