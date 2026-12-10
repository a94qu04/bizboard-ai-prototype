import { describe, expect, it } from 'vitest'
import {
  canAccessVault,
  canManageAnnouncements,
  canReadCustomField,
  canViewAllChannels,
  filterAccessibleCustomers,
  filterProductVaultRecord,
  filterVisibleFieldSchemas,
} from '@/core/aclFilter'
import type {
  CustomerAccount,
  CustomFieldSchema,
  ProductCostVault,
} from '@/types/domain'

const sampleVault: ProductCostVault = {
  productId: 'p-1',
  baseCostTwd: 6200,
  minMarginPercent: 28,
  floorPriceTwd: 9800,
  supplierName: '日商極淨科技',
  secretRebateNote: '年採購滿 500 台另返 6%',
  customSecretValues: {
    secret_rebate_code: 'REB-99',
  },
}

const schemas: CustomFieldSchema[] = [
  {
    id: 'cf-1',
    key: 'warranty_months',
    label: '保固月數',
    fieldType: 'number',
    isSecret: false,
    targetEntity: 'product',
    createdAt: '2026-12-01',
    createdBy: 'u-gm',
  },
  {
    id: 'cf-2',
    key: 'secret_rebate_code',
    label: '秘密返利代碼',
    fieldType: 'text',
    isSecret: true,
    targetEntity: 'product',
    createdAt: '2026-12-01',
    createdBy: 'u-gm',
  },
]

describe('aclFilter 雙 Schema 權限隔離引擎', () => {
  it('僅 GM、PM、採購可存取 finance_vault', () => {
    expect(canAccessVault('gm')).toBe(true)
    expect(canAccessVault('pm')).toBe(true)
    expect(canAccessVault('purchasing')).toBe(true)

    expect(canAccessVault('sales_manager')).toBe(false)
    expect(canAccessVault('senior_sales')).toBe(false)
    expect(canAccessVault('sales_specialist')).toBe(false)
    expect(canAccessVault('channel_sales')).toBe(false)
    expect(canAccessVault('sales_assistant')).toBe(false)
    expect(canAccessVault('intern')).toBe(false)
  })

  it('資深業務與工讀生在資料層完全無法取得 finance_vault 物件', () => {
    expect(
      filterProductVaultRecord(sampleVault, 'senior_sales', 'u-sales-1', schemas)
    ).toBeUndefined()
    expect(
      filterProductVaultRecord(sampleVault, 'intern', 'u-intern', schemas)
    ).toBeUndefined()
  })

  it('總經理可完整讀取 finance_vault 與機密自定義欄位', () => {
    const res = filterProductVaultRecord(sampleVault, 'gm', 'u-gm', schemas)
    expect(res?.baseCostTwd).toBe(6200)
    expect(res?.customSecretValues.secret_rebate_code).toBe('REB-99')

    const visibleSchemas = filterVisibleFieldSchemas(schemas, 'gm', 'u-gm')
    expect(visibleSchemas).toHaveLength(2)
  })

  it('非特權角色僅能看到公開欄位，除非列入白名單 allowedUserIds', () => {
    const visibleForSales = filterVisibleFieldSchemas(
      schemas,
      'senior_sales',
      'u-sales-1'
    )
    expect(visibleForSales).toHaveLength(1)
    expect(visibleForSales[0].key).toBe('warranty_months')

    const whitelistedSchema: CustomFieldSchema = {
      ...schemas[1],
      allowedUserIds: ['u-sales-1'],
    }
    expect(canReadCustomField(whitelistedSchema, 'senior_sales', 'u-sales-1')).toBe(
      true
    )
  })

  it('通路管轄權限：主管與管理層可見全部通路，一般業務僅見自己負責之通路', () => {
    expect(canViewAllChannels('gm')).toBe(true)
    expect(canViewAllChannels('pm')).toBe(true)
    expect(canViewAllChannels('purchasing')).toBe(true)
    expect(canViewAllChannels('sales_manager')).toBe(true)

    expect(canViewAllChannels('senior_sales')).toBe(false)
    expect(canViewAllChannels('sales_specialist')).toBe(false)
    expect(canViewAllChannels('channel_sales')).toBe(false)

    const mockCustomers = [
      { id: 'c1', channelKey: 'momo', name: 'Momo', ownerId: 'u-sales-1' },
      { id: 'c2', channelKey: 'kangjie', name: '康捷', ownerId: 'u-sales-2' },
      { id: 'c3', channelKey: 'pchome', name: 'PChome', ownerId: 'u-sales-3' },
    ] as CustomerAccount[]

    expect(filterAccessibleCustomers(mockCustomers, 'gm', 'u-gm')).toHaveLength(3)
    expect(
      filterAccessibleCustomers(mockCustomers, 'sales_manager', 'u-sm')
    ).toHaveLength(3)

    const mingList = filterAccessibleCustomers(
      mockCustomers,
      'senior_sales',
      'u-sales-1'
    )
    expect(mingList.map((c) => c.id)).toEqual(['c1'])

    const meilingList = filterAccessibleCustomers(
      mockCustomers,
      'sales_specialist',
      'u-sales-2'
    )
    expect(meilingList.map((c) => c.id)).toEqual(['c2'])
  })

  it('公司置頂公告管理權限：僅 GM、業務經理與 PM 可新增/編輯/刪除/置頂', () => {
    expect(canManageAnnouncements('gm')).toBe(true)
    expect(canManageAnnouncements('sales_manager')).toBe(true)
    expect(canManageAnnouncements('pm')).toBe(true)

    expect(canManageAnnouncements('purchasing')).toBe(false)
    expect(canManageAnnouncements('senior_sales')).toBe(false)
    expect(canManageAnnouncements('sales_specialist')).toBe(false)
    expect(canManageAnnouncements('channel_sales')).toBe(false)
    expect(canManageAnnouncements('sales_assistant')).toBe(false)
    expect(canManageAnnouncements('intern')).toBe(false)
  })
})
