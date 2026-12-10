import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { DEMO_USERS, ROLE_PERMISSIONS } from '@/config/roles'
import {
  SEED_ANNOUNCEMENTS,
  SEED_AUDIT_LOGS,
  SEED_CUSTOMERS,
  SEED_CUSTOM_FIELDS,
  SEED_NEW_PRODUCT_LAUNCHES,
  SEED_PROMO_CAMPAIGNS,
  SEED_PUBLIC_PRODUCTS,
  SEED_RESERVATIONS,
  SEED_TASKS,
  SEED_VAULT_COSTS,
  SEED_WAREHOUSES,
} from '@/config/seedData'
import {
  canAccessVault,
  canManageAnnouncements as checkCanManageAnnouncements,
  canViewAllChannels,
  filterAccessibleCustomers,
  filterProductVaultRecord,
  filterVisibleFieldSchemas,
} from '@/core/aclFilter'
import {
  getAnnouncementLevelLabel,
  getVisibleSortedAnnouncements,
  isAnnouncementReadByUser,
  normalizeAnnouncement,
} from '@/core/announcementEngine'
import {
  getUserThemeStorageKey,
  isTaskArchivedForUser,
  isTaskDeletedForUser,
  restoreUserTaskState,
  softDeleteUserTask,
  toggleUserArchiveTask,
} from '@/core/userTaskStateEngine'
import {
  calculateBomAvailability,
  calculateProductStockSummary,
} from '@/core/bomInventoryEngine'
import { evaluateSafeFormula, shouldShowCustomField } from '@/core/formulaEngine'
import { calculateMarginPercent } from '@/core/pricingEngine'
import type {
  Announcement,
  AnnouncementLevel,
  AnnouncementTargetTab,
  AuditLogEntry,
  ChannelImageSpec,
  CustomerAccount,
  CustomFieldSchema,
  NewProductLaunch,
  ProductCostVault,
  ProductPublic,
  ProductResolvedView,
  PromoCampaign,
  RadarAlert,
  RoleId,
  StockReservation,
  TaskItem,
  ThemeMode,
  UserTaskStateMap,
  WarehouseInventory,
  WorkspaceTab,
} from '@/types/domain'

const STORAGE_PUBLIC_KEY = 'bizboard_schema_public_v2'
const STORAGE_VAULT_KEY = 'bizboard_schema_finance_vault_v2'
const STORAGE_ROLE_KEY = 'bizboard_active_role_v2'
const STORAGE_DETAIL_FIELDS_KEY = 'bizboard_product_detail_fields_v1'
const STORAGE_USER_TASK_STATES_KEY = 'bizboard_user_task_states_v1'
const STORAGE_ROLE_BAR_COLLAPSED_KEY = 'bizboard_role_bar_collapsed_v1'

export const DEFAULT_PRODUCT_DETAIL_FIELDS = [
  'manufacturerModel',
  'internalModel',
  'productImageUrl',
  'ean',
  'unitsPerCarton',
  'cartonDimensions',
  'productDimensions',
  'description',
  'marketingLongImageUrl',
] as const

interface PublicSchemaSnapshot {
  products: ProductPublic[]
  warehouses: WarehouseInventory[]
  reservations: StockReservation[]
  customFields: CustomFieldSchema[]
  announcements: Announcement[]
  promoCampaigns: PromoCampaign[]
  newProductLaunches: NewProductLaunch[]
  tasks: TaskItem[]
  customers: CustomerAccount[]
  auditLogs: AuditLogEntry[]
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function inHoursIso(hours: number): string {
  return new Date(Date.now() + hours * 3600 * 1000).toISOString()
}

function formatNow(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`
}

export const useBizBoardStore = defineStore('bizboard', () => {
  const activeRole = ref<RoleId>(loadJson<RoleId>(STORAGE_ROLE_KEY, 'gm'))
  const isRoleBarCollapsed = ref<boolean>(loadJson<boolean>(STORAGE_ROLE_BAR_COLLAPSED_KEY, false))
  const activeTab = ref<WorkspaceTab>('radar')
  const focusedTaskId = ref<string | null>(null)
  const toastMessage = ref<string | null>(null)

  const productDetailVisibleFields = ref<string[]>(
    loadJson<string[]>(STORAGE_DETAIL_FIELDS_KEY, [...DEFAULT_PRODUCT_DETAIL_FIELDS])
  )

  // 個別使用者獨立的任務封存/刪除狀態（userTaskStates[userId]）
  const userTaskStates = ref<UserTaskStateMap>(
    loadJson<UserTaskStateMap>(STORAGE_USER_TASK_STATES_KEY, {})
  )

  function loadThemeForUser(userId: string): ThemeMode {
    try {
      const saved = localStorage.getItem(getUserThemeStorageKey(userId))
      return saved === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  }

  function applyThemeToDocument(theme: ThemeMode) {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', theme === 'dark')
    }
  }

  const currentTheme = ref<ThemeMode>(loadThemeForUser(DEMO_USERS[activeRole.value].id))
  applyThemeToDocument(currentTheme.value)

  const initialPublic = loadJson<PublicSchemaSnapshot>(STORAGE_PUBLIC_KEY, {
    products: structuredClone(SEED_PUBLIC_PRODUCTS),
    warehouses: structuredClone(SEED_WAREHOUSES),
    reservations: structuredClone(SEED_RESERVATIONS),
    customFields: structuredClone(SEED_CUSTOM_FIELDS),
    announcements: structuredClone(SEED_ANNOUNCEMENTS),
    promoCampaigns: structuredClone(SEED_PROMO_CAMPAIGNS),
    newProductLaunches: structuredClone(SEED_NEW_PRODUCT_LAUNCHES),
    tasks: structuredClone(SEED_TASKS),
    customers: structuredClone(SEED_CUSTOMERS),
    auditLogs: structuredClone(SEED_AUDIT_LOGS),
  })

  const publicProducts = ref<ProductPublic[]>(initialPublic.products)
  const warehouses = ref<WarehouseInventory[]>(initialPublic.warehouses)
  const reservations = ref<StockReservation[]>(initialPublic.reservations)
  const customFieldSchemas = ref<CustomFieldSchema[]>(initialPublic.customFields)
  const announcements = ref<Announcement[]>(
    (initialPublic.announcements ?? []).map((a) => normalizeAnnouncement(a))
  )
  const promoCampaigns = ref<PromoCampaign[]>(initialPublic.promoCampaigns)
  const newProductLaunches = ref<NewProductLaunch[]>(initialPublic.newProductLaunches)
  const tasks = ref<TaskItem[]>(initialPublic.tasks)
  const customers = ref<CustomerAccount[]>(initialPublic.customers)
  const auditLogs = ref<AuditLogEntry[]>(initialPublic.auditLogs)

  const financeVaultCosts = ref<Record<string, ProductCostVault>>(
    loadJson<Record<string, ProductCostVault>>(
      STORAGE_VAULT_KEY,
      structuredClone(SEED_VAULT_COSTS)
    )
  )

  watch(
    [
      publicProducts,
      warehouses,
      reservations,
      customFieldSchemas,
      announcements,
      promoCampaigns,
      newProductLaunches,
      tasks,
      customers,
      auditLogs,
    ],
    () => {
      const snapshot: PublicSchemaSnapshot = {
        products: publicProducts.value,
        warehouses: warehouses.value,
        reservations: reservations.value,
        customFields: customFieldSchemas.value,
        announcements: announcements.value,
        promoCampaigns: promoCampaigns.value,
        newProductLaunches: newProductLaunches.value,
        tasks: tasks.value,
        customers: customers.value,
        auditLogs: auditLogs.value,
      }
      localStorage.setItem(STORAGE_PUBLIC_KEY, JSON.stringify(snapshot))
    },
    { deep: true }
  )

  watch(
    financeVaultCosts,
    (val) => {
      localStorage.setItem(STORAGE_VAULT_KEY, JSON.stringify(val))
    },
    { deep: true }
  )

  watch(activeRole, (role) => {
    localStorage.setItem(STORAGE_ROLE_KEY, JSON.stringify(role))
    // 切換角色時自動載入該角色專屬深淺色介面記憶
    const userId = DEMO_USERS[role].id
    const nextTheme = loadThemeForUser(userId)
    currentTheme.value = nextTheme
    applyThemeToDocument(nextTheme)
  })

  watch(
    userTaskStates,
    (val) => {
      localStorage.setItem(STORAGE_USER_TASK_STATES_KEY, JSON.stringify(val))
    },
    { deep: true }
  )

  watch(
    productDetailVisibleFields,
    (fields) => {
      localStorage.setItem(STORAGE_DETAIL_FIELDS_KEY, JSON.stringify(fields))
    },
    { deep: true }
  )

  const currentUser = computed(() => DEMO_USERS[activeRole.value])
  const currentPermission = computed(() => ROLE_PERMISSIONS[activeRole.value])
  const hasVaultAccess = computed(() => canAccessVault(activeRole.value))
  const hasAllChannelsAccess = computed(() => canViewAllChannels(activeRole.value))
  const canManageAnnouncements = computed(() =>
    checkCanManageAnnouncements(activeRole.value)
  )
  const visibleAnnouncements = computed(() =>
    getVisibleSortedAnnouncements(announcements.value)
  )

  /**
   * 依當前登入角色管轄權限過濾後的合作通路 / 客戶清單
   */
  const accessibleCustomers = computed<CustomerAccount[]>(() =>
    filterAccessibleCustomers(customers.value, activeRole.value, currentUser.value.id)
  )

  function isTaskArchived(taskId: string): boolean {
    return isTaskArchivedForUser(userTaskStates.value, currentUser.value.id, taskId)
  }

  function isTaskDeleted(taskId: string): boolean {
    return isTaskDeletedForUser(userTaskStates.value, currentUser.value.id, taskId)
  }

  function toggleTheme() {
    const next: ThemeMode = currentTheme.value === 'dark' ? 'light' : 'dark'
    currentTheme.value = next
    localStorage.setItem(getUserThemeStorageKey(currentUser.value.id), next)
    applyThemeToDocument(next)
    showToast(
      next === 'dark'
        ? `🌙 已為「${currentUser.value.name}」切換為深色模式並記憶`
        : `☀️ 已為「${currentUser.value.name}」切換為淺色模式並記憶`
    )
  }

  /**
   * 動態同步的通路圖片裁切規格（自動包含所有新增通路）
   */
  const dynamicChannelImageSpecs = computed<ChannelImageSpec[]>(() =>
    customers.value.map((c) => ({
      id: c.channelKey,
      channelName: `${c.name} (${c.imageSpec.width}×${c.imageSpec.height} ${c.imageSpec.format})`,
      width: c.imageSpec.width,
      height: c.imageSpec.height,
      maxFileSizeKb: 600,
      format: c.imageSpec.format,
      contactEmail: c.contactEmail,
      mailSubjectTemplate: `[${c.name} 長圖切片素材] {sku} {productName} - ${c.imageSpec.width}x${c.imageSpec.height}`,
    }))
  )

  const visibleCustomFields = computed(() =>
    filterVisibleFieldSchemas(
      customFieldSchemas.value,
      activeRole.value,
      currentUser.value.id
    )
  )

  const resolvedProducts = computed<ProductResolvedView[]>(() => {
    const role = activeRole.value
    const userId = currentUser.value.id
    const schemas = visibleCustomFields.value

    return publicProducts.value.map((prod) => {
      const filteredVault = filterProductVaultRecord(
        financeVaultCosts.value[prod.id],
        role,
        userId,
        customFieldSchemas.value
      )

      const stock = calculateProductStockSummary(
        prod.id,
        warehouses.value,
        reservations.value
      )

      let bomMaxBuildableSets: number | undefined
      let bomBottleneckName: string | undefined

      if (prod.type === 'bom_bundle' && prod.bomComponents) {
        const bomRes = calculateBomAvailability(
          prod.bomComponents,
          publicProducts.value,
          warehouses.value,
          reservations.value,
          hasVaultAccess.value ? financeVaultCosts.value : undefined
        )
        bomMaxBuildableSets = bomRes.maxBuildableSets
        bomBottleneckName = bomRes.bottleneckProductName
      }

      const effectiveMarginPercent =
        filteredVault && filteredVault.baseCostTwd > 0
          ? calculateMarginPercent(
              prod.channelPrices.momo ?? prod.listPrice,
              filteredVault.baseCostTwd
            )
          : undefined

      const computedCustomValues: Record<string, string | number> = {}
      for (const schema of schemas) {
        if (schema.targetEntity !== 'product') continue
        if (!shouldShowCustomField(schema, prod)) continue

        if (schema.fieldType === 'formula' && schema.formula) {
          computedCustomValues[schema.key] = evaluateSafeFormula(schema.formula, {
            listPrice: prod.listPrice,
            momoPrice: prod.channelPrices.momo,
            dahuaPrice: prod.channelPrices.dahua,
            b2bPrice: prod.channelPrices.b2b,
            baseCostTwd: filteredVault?.baseCostTwd,
            floorPriceTwd: filteredVault?.floorPriceTwd,
          })
        } else if (schema.isSecret) {
          computedCustomValues[schema.key] =
            filteredVault?.customSecretValues?.[schema.key] ?? '—'
        } else {
          computedCustomValues[schema.key] =
            prod.customPublicValues?.[schema.key] ?? '—'
        }
      }

      return {
        ...prod,
        vault: filteredVault,
        effectiveMarginPercent,
        bomMaxBuildableSets,
        bomBottleneckName,
        totalOnHand: stock.totalOnHand,
        totalReserved: stock.totalReserved,
        freeSellablePool: stock.freeSellablePool,
        computedCustomValues,
      }
    })
  })

  /**
   * 🚦 紅綠燈待辦雷達（已移除匯率波動預警）
   */
  const radarAlerts = computed<RadarAlert[]>(() => {
    const alerts: RadarAlert[] = []

    tasks.value
      .filter((t) => t.status === 'pending' && !isTaskArchived(t.id) && !isTaskDeleted(t.id))
      .forEach((t) => {
        alerts.push({
          id: `rad-task-${t.id}`,
          level: t.priority,
          category: t.internSafetyLocked ? '主管異常' : 'SLA 跟催',
          title: t.title,
          detail: `${t.slaLabel}｜申請人：${t.creatorName}（負責：${t.assigneeName}）`,
          actionLabel: '前往簽核',
          targetTab: 'tasks',
          relatedId: t.id,
          timestamp: t.dueAt,
        })
      })

    alerts.push({
      id: 'rad-promo-restore',
      level: 'red',
      category: '檔期恢復原價',
      title: 'Momo 雙 12 檔期結束自動恢復原價倒數',
      detail: '12/15 00:00 系統將把「極淨空氣清淨機 Pro」等 2 品項恢復原價，請業務確認窗口回價截圖。',
      actionLabel: '檢視檔期任務',
      targetTab: 'tasks',
      relatedId: 'task-3',
      timestamp: '12/15 00:00',
    })

    publicProducts.value
      .filter((p) => p.nearExpiryBatch)
      .forEach((p) => {
        const b = p.nearExpiryBatch!
        alerts.push({
          id: `rad-exp-${p.id}`,
          level: 'amber',
          category: '效期出清',
          title: `${p.name} 批號 ${b.batchNo} 剩餘 ${b.daysRemaining} 天（${b.qty} ${p.unit}）`,
          detail: b.clearanceSuggestion,
          actionLabel: '前往處理',
          targetTab: 'products',
          relatedId: p.id,
          timestamp: `效期 ${b.expiryDate}`,
        })
      })

    customers.value.forEach((c) => {
      const pct = Math.round((c.currentRevenueTwd / c.annualTargetTwd) * 100)
      if (pct >= 85) {
        alerts.push({
          id: `rad-reb-${c.id}`,
          level: 'green',
          category: '返利達標',
          title: `${c.name} 年度返利達標率已達 ${pct}%`,
          detail: `目前累計 NT$ ${(c.currentRevenueTwd / 10000).toFixed(0)} 萬，距下一階返利僅差 NT$ ${Math.max(0, (c.nextTierThresholdTwd - c.currentRevenueTwd) / 10000).toFixed(0)} 萬。`,
          actionLabel: '檢視客戶檔案',
          targetTab: 'crm',
          relatedId: c.id,
          timestamp: '年度追蹤',
        })
      }
      if (c.silentDays >= 14) {
        alerts.push({
          id: `rad-silent-${c.id}`,
          level: 'amber',
          category: '沉默客戶',
          title: `${c.name} 已連續 ${c.silentDays} 天無下單或拜訪紀錄`,
          detail: `負責業務：${c.ownerName}。建議安排回訪或寄送自助補貨連結。`,
          actionLabel: '前往 CRM',
          targetTab: 'crm',
          relatedId: c.id,
          timestamp: `${c.silentDays} 天前`,
        })
      }
    })

    return alerts
  })

  // === Actions ===
  function showToast(msg: string) {
    toastMessage.value = msg
    setTimeout(() => {
      if (toastMessage.value === msg) {
        toastMessage.value = null
      }
    }, 3600)
  }

  function navigateToTask(taskId: string) {
    focusedTaskId.value = taskId
    activeTab.value = 'tasks'
  }

  function appendAuditLog(
    action: string,
    target: string,
    detail: string,
    severity: AuditLogEntry['severity'] = 'info'
  ) {
    auditLogs.value.unshift({
      id: `aud-${Date.now()}`,
      timestamp: `${formatNow()}:${String(new Date().getSeconds()).padStart(2, '0')}`,
      userId: currentUser.value.id,
      userName: currentUser.value.name,
      role: activeRole.value,
      action,
      target,
      detail,
      severity,
    })
  }

  function switchRole(role: RoleId) {
    activeRole.value = role
    if (!ROLE_PERMISSIONS[role].canManageAdminRules && activeTab.value === 'admin') {
      activeTab.value = 'radar'
    }
    const perm = ROLE_PERMISSIONS[role]
    if (perm.canAccessFinanceVault) {
      appendAuditLog(
        '切換至機密權限角色',
        'finance_vault',
        `以「${perm.label}」身分啟用機密成本檢視與防拍浮水印`,
        'vault_access'
      )
    }
    showToast(`已切換職級：${perm.label}`)
  }

  function addCustomerChannel(payload: {
    name: string
    channelType: string
    defaultRebatePercent: number
    defaultBackendFeePercent: number
    defaultReturnRatePercent: number
    contactEmail: string
    imageWidth: number
    imageHeight: number
    imageFormat: 'JPG' | 'PNG' | 'WebP'
    ownerId: string
    ownerName: string
  }) {
    const channelKey = `ch_${Date.now().toString(36)}`
    const newCust: CustomerAccount = {
      id: `cust-${Date.now()}`,
      channelKey,
      name: payload.name.trim(),
      channelType: payload.channelType,
      ownerId: payload.ownerId,
      ownerName: payload.ownerName,
      annualTargetTwd: 3000000,
      currentRevenueTwd: 0,
      rebateTierPercent: 2.0,
      nextTierThresholdTwd: 3000000,
      defaultRebatePercent: payload.defaultRebatePercent,
      defaultBackendFeePercent: payload.defaultBackendFeePercent,
      defaultReturnRatePercent: payload.defaultReturnRatePercent,
      imageSpec: {
        width: payload.imageWidth,
        height: payload.imageHeight,
        format: payload.imageFormat,
      },
      silentDays: 0,
      contactEmail: payload.contactEmail || 'ops@channel.example.tw',
      contractEnd: '2027-12-31',
      newProductMilestones: [
        { stage: '1. 新品提報簡報寄送', done: false },
        { stage: '2. 樣品評測與價格談定', done: false },
        { stage: '3. 條碼建檔與箱規確認', done: false },
        { stage: '4. 檔期與版位排定', done: false },
        { stage: '5. 首批上架開賣完成', done: false },
      ],
      timeline: [
        {
          id: `tl-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
          author: currentUser.value.name,
          type: 'contract',
          summary: `建立新合作通路「${payload.name}」（預設回饋 ${payload.defaultRebatePercent}% / 後扣 ${payload.defaultBackendFeePercent}%），指派負責業務：${payload.ownerName}。`,
        },
      ],
      competitorAlerts: [],
    }
    customers.value.push(newCust)

    // 同步為現有商品建立預設通路價（9 折牌價）
    publicProducts.value.forEach((p) => {
      p.channelPrices[channelKey] = Math.round(p.listPrice * 0.9)
    })

    appendAuditLog(
      '新增合作通路 / 客戶',
      channelKey,
      `${newCust.name}（負責業務：${newCust.ownerName}）已同步至全站下拉選單與試算器`,
      'info'
    )
    showToast(`🎉 已新增合作通路「${newCust.name}」，全站下拉選單與試算器已即時同步！`)
    return newCust
  }

  function toggleProductDetailField(fieldKey: string) {
    if (productDetailVisibleFields.value.includes(fieldKey)) {
      productDetailVisibleFields.value = productDetailVisibleFields.value.filter(
        (k) => k !== fieldKey
      )
    } else {
      productDetailVisibleFields.value = [...productDetailVisibleFields.value, fieldKey]
    }
  }

  function togglePriceFreeze(productId: string) {
    if (!currentPermission.value.canFreezePrice) {
      showToast('權限不足：僅主管、PM、採購或總經理可操作緊急凍結報價')
      return
    }
    const prod = publicProducts.value.find((p) => p.id === productId)
    if (!prod) return
    prod.isPriceFrozen = !prod.isPriceFrozen
    prod.freezeReason = prod.isPriceFrozen
      ? `由 ${currentUser.value.name} (${currentUser.value.roleLabel}) 啟動緊急凍結`
      : undefined
    appendAuditLog(
      prod.isPriceFrozen ? '啟動緊急凍結報價' : '解除報價凍結',
      prod.sku,
      `${prod.name} 報價狀態更新為：${prod.isPriceFrozen ? '已凍結' : '正常可報價'}`,
      'warning'
    )
    showToast(
      prod.isPriceFrozen
        ? `❄️ 已緊急凍結「${prod.name}」所有報價`
        : `✅ 已解除「${prod.name}」報價凍結`
    )
  }

  function createStockReservation(payload: {
    productId: string
    warehouseId: string
    warehouseName: string
    quantity: number
    customerName: string
    hours: number
  }): { ok: boolean; message: string } {
    if (!currentPermission.value.canReserveStock) {
      return {
        ok: false,
        message: '🛡️ 權限攔截：您目前的角色禁止建立庫存保留鎖定單。',
      }
    }
    const wh = warehouses.value.find(
      (w) => w.productId === payload.productId && w.warehouseId === payload.warehouseId
    )
    const prod = publicProducts.value.find((p) => p.id === payload.productId)
    if (!wh || !prod) {
      return { ok: false, message: '找不到對應倉庫或商品資料。' }
    }

    const activeReservedInWh = reservations.value
      .filter(
        (r) =>
          r.productId === payload.productId &&
          r.warehouseId === payload.warehouseId &&
          r.status === 'active'
      )
      .reduce((s, r) => s + r.quantity, 0)

    const available = wh.totalOnHand - activeReservedInWh
    if (payload.quantity <= 0 || payload.quantity > available) {
      return {
        ok: false,
        message: `鎖定失敗：${wh.warehouseName} 自由可售池僅剩 ${available} ${prod.unit}。`,
      }
    }

    reservations.value.unshift({
      id: `res-${Date.now()}`,
      productId: payload.productId,
      warehouseId: payload.warehouseId,
      warehouseName: payload.warehouseName,
      salesUserId: currentUser.value.id,
      salesUserName: currentUser.value.name,
      customerName: payload.customerName,
      quantity: payload.quantity,
      expiresAt: inHoursIso(payload.hours),
      createdAt: new Date().toISOString(),
      status: 'active',
    })

    appendAuditLog(
      '建立庫存鎖定單',
      `${prod.sku} / ${payload.warehouseName}`,
      `為【${payload.customerName}】鎖定 ${payload.quantity} ${prod.unit}（${payload.hours} 小時後自動釋放）`,
      'info'
    )
    showToast(`🔒 已鎖定 ${prod.name} × ${payload.quantity} ${prod.unit}`)
    return { ok: true, message: '鎖定成功！' }
  }

  function releaseReservation(reservationId: string) {
    const target = reservations.value.find((r) => r.id === reservationId)
    if (!target) return
    target.status = 'released'
    appendAuditLog(
      '釋放鎖定庫存',
      target.id,
      `釋放【${target.customerName}】鎖定數量 ${target.quantity}`,
      'info'
    )
    showToast(`✅ 已釋放「${target.customerName}」保留庫存，回歸自由可售池`)
  }

  function submitPriceChange(
    productId: string,
    channelKey: string,
    newPrice: number,
    note: string,
    options?: {
      forceApprovalTask?: boolean
      rebatePercent?: number
      backendFeePercent?: number
      returnRatePercent?: number
    }
  ) {
    const prod = publicProducts.value.find((p) => p.id === productId)
    if (!prod) return
    if (prod.isPriceFrozen) {
      showToast('❄️ 商品目前為緊急凍結狀態，禁止修改價格！')
      return
    }

    const oldPrice = prod.channelPrices[channelKey] ?? prod.listPrice
    const cust = customers.value.find((c) => c.channelKey === channelKey)
    const chName = cust?.name ?? channelKey

    if (!currentPermission.value.canDirectEditPrice || options?.forceApprovalTask) {
      const isSafetyLocked = currentPermission.value.requiresSafetyLockApproval
      tasks.value.unshift({
        id: `task-${Date.now()}`,
        type: 'price_approval',
        title: `${isSafetyLocked ? '【實習生安全鎖】' : ''}${chName} - ${prod.name} 調價申請（NT$ ${oldPrice.toLocaleString()} -> NT$ ${newPrice.toLocaleString()}）`,
        description: note || `申請將 ${chName} 售價由 NT$ ${oldPrice} 調整為 NT$ ${newPrice}`,
        assigneeId: 'u-sm',
        assigneeName: '黃淑芬 (業務經理)',
        creatorId: currentUser.value.id,
        creatorName: `${currentUser.value.name} (${currentUser.value.roleLabel})`,
        status: 'pending',
        priority: isSafetyLocked ? 'amber' : 'red',
        dueAt: '24 小時內',
        slaLabel: isSafetyLocked ? '安全鎖隔離待核' : '待主管簽核',
        productId: prod.id,
        channelKey,
        channelName: chName,
        currentPrice: oldPrice,
        proposedPrice: newPrice,
        rebatePercent: options?.rebatePercent ?? cust?.defaultRebatePercent ?? 10,
        backendFeePercent: options?.backendFeePercent ?? cust?.defaultBackendFeePercent ?? 5,
        returnRatePercent: options?.returnRatePercent ?? cust?.defaultReturnRatePercent ?? 3,
        internSafetyLocked: isSafetyLocked,
      })
      appendAuditLog(
        isSafetyLocked ? '觸發安全鎖隔離' : '提交調價簽核單',
        prod.sku,
        `${chName} 售價 ${oldPrice} -> ${newPrice}`,
        isSafetyLocked ? 'warning' : 'info'
      )
      showToast(
        isSafetyLocked
          ? '🛡️ 實習生安全鎖生效：已轉入待主管簽核草稿區'
          : `📨 已送出「${chName}」調價簽核單至任務中心`
      )
      return
    }

    prod.channelPrices[channelKey] = newPrice
    prod.updatedAt = formatNow()
    prod.updatedBy = `${currentUser.value.name} (${currentUser.value.roleLabel})`
    appendAuditLog(
      '直接更新通路價格',
      prod.sku,
      `${chName} 售價由 NT$ ${oldPrice} 更新為 NT$ ${newPrice}`,
      'info'
    )
    showToast(`✅ 已更新 ${prod.name} (${chName}) 售價為 NT$ ${newPrice.toLocaleString()}`)
  }

  function applyExcelDiffRows(
    rows: {
      sku: string
      name: string
      listPrice: number
      momoPrice: number
      dahuaPrice: number
      status: string
      existingProductId?: string
    }[]
  ) {
    let appliedCount = 0
    for (const r of rows) {
      if (r.status === 'violation' || r.status === 'unchanged') continue
      if (r.status === 'modified' && r.existingProductId) {
        const prod = publicProducts.value.find((p) => p.id === r.existingProductId)
        if (prod && !prod.isPriceFrozen) {
          if (currentPermission.value.canDirectEditPrice) {
            prod.listPrice = r.listPrice
            prod.channelPrices.momo = r.momoPrice
            prod.channelPrices.dahua = r.dahuaPrice
            prod.updatedAt = formatNow()
            prod.updatedBy = currentUser.value.name
          } else {
            submitPriceChange(
              prod.id,
              'momo',
              r.momoPrice,
              '透過 Excel 智慧比對批次提交調價'
            )
          }
          appliedCount++
        }
      } else if (r.status === 'new') {
        const newId = `p-new-${Date.now()}-${appliedCount}`
        publicProducts.value.push({
          id: newId,
          sku: r.sku,
          ean: `4710888${Math.floor(100000 + Math.random() * 899999)}`,
          name: r.name,
          category: '新匯入商品',
          type: 'physical',
          unit: '件',
          listPrice: r.listPrice,
          channelPrices: { momo: r.momoPrice, dahua: r.dahuaPrice, b2b: r.dahuaPrice },
          specSummary: '透過 Excel 智慧貼上建立',
          isPriceFrozen: false,
          customPublicValues: {},
          updatedAt: formatNow(),
          updatedBy: currentUser.value.name,
        })
        appliedCount++
      }
    }
    appendAuditLog(
      'Excel 智慧批次更新',
      'public.products',
      `成功處理 ${appliedCount} 筆新增/修改項目`,
      'info'
    )
    showToast(`📥 已套用 ${appliedCount} 筆 Excel 異動項目`)
  }

  function reviewTask(
    taskId: string,
    decision: 'approved' | 'rejected',
    note: string,
    adjustedPrice?: number
  ) {
    if (!currentPermission.value.canApprovePricing) {
      showToast('權限不足：僅業務經理、PM 或總經理可執行簽核')
      return
    }
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task) return

    task.previousSnapshot = {
      title: task.title,
      description: task.description,
      proposedPrice: task.proposedPrice,
      status: task.status,
      dueAt: task.dueAt,
    }

    const finalPrice =
      typeof adjustedPrice === 'number' && adjustedPrice > 0
        ? adjustedPrice
        : task.proposedPrice

    if (decision === 'approved' && finalPrice) {
      task.proposedPrice = finalPrice
    }

    task.status = decision
    task.reviewNotes =
      note ||
      (decision === 'approved'
        ? `核准執行（核定售價 NT$ ${finalPrice?.toLocaleString() ?? '-'}）`
        : '退回重新評估')

    if (decision === 'approved' && task.productId && finalPrice) {
      const prod = publicProducts.value.find((p) => p.id === task.productId)
      if (prod) {
        const chKey = task.channelKey ?? 'dahua'
        prod.channelPrices[chKey] = finalPrice
        prod.updatedAt = formatNow()
        prod.updatedBy = `${currentUser.value.name} (核准)`
      }
      // 同步更新關聯檔期專案最後更新時間
      promoCampaigns.value.forEach((c) => {
        if (c.linkedTaskId === task.id) {
          c.priceUpdatedAt = formatNow()
        }
      })
    }

    appendAuditLog(
      decision === 'approved' ? '核准調價任務' : '退回調價任務',
      task.id,
      `${task.title}｜核定價：${finalPrice ?? '-'}｜批示：${task.reviewNotes}`,
      'info'
    )
    showToast(
      decision === 'approved'
        ? `✅ 已核准並同步最新售價 NT$ ${finalPrice?.toLocaleString() ?? ''}`
        : '↩️ 已退回該簽核申請'
    )
  }

  function editTask(
    taskId: string,
    updates: { title: string; description: string; dueAt: string; proposedPrice?: number }
  ) {
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task) return
    task.previousSnapshot = {
      title: task.title,
      description: task.description,
      proposedPrice: task.proposedPrice,
      status: task.status,
      dueAt: task.dueAt,
    }
    task.title = updates.title
    task.description = updates.description
    task.dueAt = updates.dueAt
    if (typeof updates.proposedPrice === 'number' && updates.proposedPrice > 0) {
      task.proposedPrice = updates.proposedPrice
    }
    appendAuditLog('編輯任務卡片', task.id, `更新任務：${task.title}`, 'info')
    showToast('✏️ 已更新任務卡片（可隨時點擊「復原」還原）')
  }

  function softDeleteTask(taskId: string) {
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task) return
    userTaskStates.value = softDeleteUserTask(
      userTaskStates.value,
      currentUser.value.id,
      taskId
    )
    appendAuditLog(
      '刪除任務卡片（個人視圖）',
      task.id,
      `${currentUser.value.name} 將任務移入個人回收區：${task.title}`,
      'warning'
    )
    showToast('🗑️ 已移入您的個人回收區（不影響其他同事，可隨時復原）')
  }

  function restoreTask(taskId: string) {
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task) return
    const result = restoreUserTaskState(
      userTaskStates.value,
      currentUser.value.id,
      taskId
    )
    if (result.restoredFrom === 'deleted') {
      userTaskStates.value = result.nextStates
      showToast('↩️ 已從個人回收區還原該任務卡片')
      return
    }
    if (result.restoredFrom === 'archived') {
      userTaskStates.value = result.nextStates
      showToast('↩️ 已解除個人封存並移回進行中列表')
      return
    }
    if (task.previousSnapshot) {
      task.title = task.previousSnapshot.title
      task.description = task.previousSnapshot.description
      task.proposedPrice = task.previousSnapshot.proposedPrice
      task.status = task.previousSnapshot.status
      task.dueAt = task.previousSnapshot.dueAt
      task.previousSnapshot = undefined
      showToast('↩️ 已復原為上一版本狀態')
    }
  }

  function toggleArchiveTask(taskId: string) {
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task) return
    const result = toggleUserArchiveTask(
      userTaskStates.value,
      currentUser.value.id,
      taskId
    )
    userTaskStates.value = result.nextStates
    appendAuditLog(
      result.archived ? '封存任務卡片（個人視圖）' : '取消封存任務（個人視圖）',
      task.id,
      `${currentUser.value.name}：${task.title}`,
      'info'
    )
    showToast(
      result.archived
        ? '📦 已封存至您的個人封存分頁（不影響其他同事）'
        : '↩️ 已移回您的日常待辦'
    )
  }

  function toggleSalesChecklist(
    taskId: string,
    field: 'sent' | 'clientConfirmed' | 'photoUploaded'
  ) {
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task) return
    if (!task.salesChecklist) {
      task.salesChecklist = { sent: false, clientConfirmed: false, photoUploaded: false }
    }
    task.salesChecklist[field] = !task.salesChecklist[field]
    if (field === 'photoUploaded' && task.salesChecklist.photoUploaded) {
      task.salesChecklist.photoLabel = `IMG_EXPO_${new Date().getHours()}${new Date().getMinutes()}.webp (已自動壓縮 1200px)`
    }
    if (
      task.salesChecklist.sent &&
      task.salesChecklist.clientConfirmed &&
      task.salesChecklist.photoUploaded
    ) {
      task.status = 'completed'
    }
    showToast('已更新業務執行回報狀態')
  }

  function toggleMilestone(taskId: string, idx: number) {
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task?.milestones?.[idx]) return
    task.milestones[idx].done = !task.milestones[idx].done
    const doneCount = task.milestones.filter((m) => m.done).length
    task.slaLabel = `進度 ${doneCount}/${task.milestones.length}`
    if (doneCount === task.milestones.length) {
      task.status = 'completed'
    }
    // 同步首頁新品上市進度
    newProductLaunches.value.forEach((l) => {
      if (l.linkedTaskId === taskId) {
        l.progressPercent = Math.round((doneCount / task.milestones!.length) * 100)
        l.statusText = `進倉里程碑 ${doneCount}/${task.milestones!.length}`
        l.infoUpdatedAt = formatNow()
      }
    })
  }

  function toggleCustomerMilestone(customerId: string, idx: number) {
    if (!currentPermission.value.canUpdateCrmProgress) {
      showToast('權限不足：僅業務、業務經理、PM 或 GM 可更新客戶進度')
      return
    }
    const cust = customers.value.find((c) => c.id === customerId)
    if (!cust?.newProductMilestones?.[idx]) return
    cust.newProductMilestones[idx].done = !cust.newProductMilestones[idx].done
    cust.silentDays = 0
    showToast(`✅ 已更新「${cust.name}」新品上架進度節點`)
  }

  function addCustomerTimelineEntry(
    customerId: string,
    payload: { type: 'visit' | 'negotiation' | 'contract' | 'promo'; summary: string; addRevenueTwd?: number }
  ) {
    if (!currentPermission.value.canUpdateCrmProgress) {
      showToast('權限不足：僅業務與主管可新增拜訪紀錄')
      return
    }
    const cust = customers.value.find((c) => c.id === customerId)
    if (!cust) return
    cust.timeline.unshift({
      id: `tl-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      author: currentUser.value.name,
      type: payload.type,
      summary: payload.summary,
    })
    cust.silentDays = 0
    if (payload.addRevenueTwd && payload.addRevenueTwd > 0) {
      cust.currentRevenueTwd += payload.addRevenueTwd
    }
    showToast(`📝 已新增「${cust.name}」拜訪與合約進度紀錄`)
  }

  function addCustomerMeetingRecord(
    customerId: string,
    payload: {
      dateTime: string
      location: string
      attendees: string
      summary?: string
      decisions?: string
      nextFollowUpDate?: string
    }
  ): { ok: boolean; message?: string } {
    if (!payload.dateTime.trim() || !payload.location.trim() || !payload.attendees.trim()) {
      return { ok: false, message: '請填寫必填欄位：日期時間、地點與與會人員。' }
    }
    const cust = customers.value.find((c) => c.id === customerId)
    if (!cust) return { ok: false, message: '找不到對應的客戶資料。' }

    const formattedDate = payload.dateTime.replace('T', ' ')
    cust.timeline.unshift({
      id: `tl-mtg-${Date.now()}`,
      date: formattedDate.slice(0, 10),
      author: currentUser.value.name,
      type: 'meeting',
      summary: payload.summary?.trim() || `於「${payload.location.trim()}」召開客戶會議`,
      meetingMeta: {
        dateTime: formattedDate,
        location: payload.location.trim(),
        attendees: payload.attendees.trim(),
        decisions: payload.decisions?.trim() || undefined,
        nextFollowUpDate: payload.nextFollowUpDate?.trim() || undefined,
      },
    })
    cust.silentDays = 0
    appendAuditLog(
      '新增客戶會議記錄',
      cust.name,
      `時間：${formattedDate}｜地點：${payload.location.trim()}｜與會：${payload.attendees.trim()}`,
      'info'
    )
    showToast(`🗓️ 已新增「${cust.name}」會議記錄並加入互動時間軸`)
    return { ok: true }
  }

  function addCustomFieldSchema(payload: Omit<CustomFieldSchema, 'id' | 'createdAt' | 'createdBy'>) {
    if (!currentPermission.value.canManageAdminRules) {
      showToast('僅總經理或 PM 可新增動態自定義欄位')
      return
    }
    const schema: CustomFieldSchema = {
      ...payload,
      id: `cf-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
      createdBy: `${currentUser.value.name} (${currentUser.value.roleLabel})`,
    }
    customFieldSchemas.value.push(schema)

    publicProducts.value.forEach((p, i) => {
      if (schema.fieldType === 'formula') return
      const sampleVal =
        schema.fieldType === 'number'
          ? (i + 1) * 10
          : schema.fieldType === 'select' && schema.selectOptions?.length
          ? schema.selectOptions[0]
          : schema.fieldType === 'lookup'
          ? '公司總倉'
          : schema.isSecret
          ? `VAULT-CODE-${i + 1}`
          : `預設值-${i + 1}`

      if (schema.isSecret) {
        if (!financeVaultCosts.value[p.id]) {
          financeVaultCosts.value[p.id] = {
            productId: p.id,
            baseCostTwd: 0,
            minMarginPercent: 20,
            floorPriceTwd: 0,
            supplierName: '-',
            secretRebateNote: '-',
            customSecretValues: {},
          }
        }
        financeVaultCosts.value[p.id].customSecretValues[schema.key] = sampleVal
      } else {
        p.customPublicValues[schema.key] = sampleVal
      }
    })

    appendAuditLog(
      '新增動態客製欄位',
      schema.key,
      `欄位名稱：${schema.label}｜型別：${schema.fieldType}｜機密隔離：${schema.isSecret ? '是 (finance_vault)' : '否 (public)'}`,
      schema.isSecret ? 'vault_access' : 'info'
    )
    showToast(
      `✨ 已動態新增${schema.isSecret ? ' 🔒 機密' : '公開'}欄位「${schema.label}」，商品試算表已即時生效！`
    )
  }

  function updateCustomFieldSchema(
    id: string,
    updates: Partial<Omit<CustomFieldSchema, 'id' | 'key' | 'createdAt' | 'createdBy'>>
  ) {
    if (!currentPermission.value.canManageAdminRules) {
      showToast('權限不足')
      return
    }
    const target = customFieldSchemas.value.find((f) => f.id === id)
    if (!target) return
    Object.assign(target, updates)
    appendAuditLog('修改動態客製欄位', target.key, `已更新欄位「${target.label}」設定`, 'info')
    showToast(`✏️ 已更新動態欄位「${target.label}」並同步至全站表單`)
  }

  function deleteCustomFieldSchema(id: string) {
    if (!currentPermission.value.canManageAdminRules) {
      showToast('權限不足')
      return
    }
    const target = customFieldSchemas.value.find((f) => f.id === id)
    if (!target) return
    customFieldSchemas.value = customFieldSchemas.value.filter((f) => f.id !== id)
    appendAuditLog('刪除動態客製欄位', target.key, `已移除欄位「${target.label}」`, 'warning')
    showToast(`🗑️ 已刪除動態欄位「${target.label}」`)
  }

  function executeHandover(fromUserId: string, toUserId: string, toUserName: string) {
    if (!currentPermission.value.canManageAdminRules) {
      showToast('權限不足')
      return
    }
    let custCount = 0
    let taskCount = 0
    let resCount = 0

    customers.value.forEach((c) => {
      if (c.ownerId === fromUserId) {
        c.ownerId = toUserId
        c.ownerName = toUserName
        custCount++
      }
    })
    tasks.value.forEach((t) => {
      if (t.assigneeId === fromUserId && t.status !== 'completed') {
        t.assigneeId = toUserId
        t.assigneeName = toUserName
        taskCount++
      }
    })
    reservations.value.forEach((r) => {
      if (r.salesUserId === fromUserId && r.status === 'active') {
        r.salesUserId = toUserId
        r.salesUserName = toUserName
        resCount++
      }
    })

    appendAuditLog(
      '執行請假/離職一鍵交接',
      `${fromUserId} -> ${toUserId}`,
      `已移轉 ${custCount} 位客戶、${taskCount} 筆待辦任務、${resCount} 筆有效鎖定庫存給 ${toUserName}`,
      'warning'
    )
    showToast(
      `🤝 交接完成！已移轉 ${custCount} 客戶、${taskCount} 任務、${resCount} 鎖定庫存給 ${toUserName}`
    )
  }

  function addCompetitorAlert(
    customerId: string,
    alert: {
      competitorName: string
      productName: string
      competitorPrice: number
      ourPrice: number
      channel: string
      note: string
    }
  ) {
    const cust = customers.value.find((c) => c.id === customerId)
    if (!cust) return
    cust.competitorAlerts.unshift({
      id: `comp-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      reporter: currentUser.value.name,
      ...alert,
    })
    showToast('🚨 已登錄競品破盤情報並同步至情報庫')
  }

  function resetDemoData() {
    localStorage.removeItem(STORAGE_PUBLIC_KEY)
    localStorage.removeItem(STORAGE_VAULT_KEY)
    localStorage.removeItem(STORAGE_DETAIL_FIELDS_KEY)
    localStorage.removeItem(STORAGE_USER_TASK_STATES_KEY)
    publicProducts.value = structuredClone(SEED_PUBLIC_PRODUCTS)
    warehouses.value = structuredClone(SEED_WAREHOUSES)
    reservations.value = structuredClone(SEED_RESERVATIONS)
    customFieldSchemas.value = structuredClone(SEED_CUSTOM_FIELDS)
    announcements.value = structuredClone(SEED_ANNOUNCEMENTS)
    promoCampaigns.value = structuredClone(SEED_PROMO_CAMPAIGNS)
    newProductLaunches.value = structuredClone(SEED_NEW_PRODUCT_LAUNCHES)
    tasks.value = structuredClone(SEED_TASKS)
    customers.value = structuredClone(SEED_CUSTOMERS)
    auditLogs.value = structuredClone(SEED_AUDIT_LOGS)
    financeVaultCosts.value = structuredClone(SEED_VAULT_COSTS)
    productDetailVisibleFields.value = [...DEFAULT_PRODUCT_DETAIL_FIELDS]
    userTaskStates.value = {}
    showToast('🔄 已重置所有雙 Schema 模擬範例資料')
  }

  function addAnnouncement(payload: {
    title: string
    level: AnnouncementLevel
    pinned: boolean
    expiresAt?: string
    content: string
    targetTab?: AnnouncementTargetTab
  }): { ok: boolean; message?: string; item?: Announcement } {
    if (!canManageAnnouncements.value) {
      showToast('🛡️ 權限不足：僅總經理、業務經理與產品經理可發布公司公告')
      return { ok: false, message: '權限不足' }
    }
    const cleanTitle = payload.title.trim()
    if (!cleanTitle) {
      return { ok: false, message: '請輸入佈告標題' }
    }
    const nowStr = formatNow()
    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      title: cleanTitle,
      content: payload.content.trim(),
      level: payload.level,
      pinned: Boolean(payload.pinned),
      author: `${currentUser.value.name} · ${currentUser.value.roleLabel}`,
      publishedAt: nowStr,
      updatedAt: nowStr,
      expiresAt: payload.expiresAt?.trim() || undefined,
      targetTab: payload.targetTab || undefined,
      readByUserIds: [currentUser.value.id],
      tag: getAnnouncementLevelLabel(payload.level),
    }
    announcements.value.unshift(newAnn)
    appendAuditLog(
      '發布公司公告',
      newAnn.id,
      `${newAnn.tag} ${newAnn.title}${newAnn.pinned ? '（已置頂）' : ''}`,
      'info'
    )
    showToast(`📢 已發布公告「${newAnn.title}」`)
    return { ok: true, item: newAnn }
  }

  function updateAnnouncement(
    id: string,
    payload: {
      title: string
      level: AnnouncementLevel
      pinned: boolean
      expiresAt?: string
      content: string
      targetTab?: AnnouncementTargetTab
    }
  ): { ok: boolean; message?: string } {
    if (!canManageAnnouncements.value) {
      showToast('🛡️ 權限不足：僅總經理、業務經理與產品經理可編輯公司公告')
      return { ok: false, message: '權限不足' }
    }
    const cleanTitle = payload.title.trim()
    if (!cleanTitle) {
      return { ok: false, message: '請輸入佈告標題' }
    }
    const target = announcements.value.find((a) => a.id === id)
    if (!target) {
      return { ok: false, message: '找不到該則公告' }
    }
    target.title = cleanTitle
    target.level = payload.level
    target.tag = getAnnouncementLevelLabel(payload.level)
    target.pinned = Boolean(payload.pinned)
    target.expiresAt = payload.expiresAt?.trim() || undefined
    target.content = payload.content.trim()
    target.targetTab = payload.targetTab || undefined
    target.updatedAt = formatNow()
    target.author = `${currentUser.value.name} · ${currentUser.value.roleLabel}`

    appendAuditLog(
      '編輯公司公告',
      target.id,
      `更新公告「${target.title}」（${target.tag}）`,
      'info'
    )
    showToast(`✏️ 已更新公告「${target.title}」`)
    return { ok: true }
  }

  function toggleAnnouncementPin(id: string) {
    if (!canManageAnnouncements.value) {
      showToast('🛡️ 權限不足：僅總經理、業務經理與產品經理可置頂或取消置頂公告')
      return
    }
    const target = announcements.value.find((a) => a.id === id)
    if (!target) return
    target.pinned = !target.pinned
    target.updatedAt = formatNow()
    target.author = `${currentUser.value.name} · ${currentUser.value.roleLabel}`
    appendAuditLog(
      target.pinned ? '置頂公司公告' : '取消置頂公司公告',
      target.id,
      `${target.title}`,
      'info'
    )
    showToast(
      target.pinned
        ? `📌 已將「${target.title}」設為置頂公告`
        : `📍 已取消「${target.title}」置頂狀態`
    )
  }

  function deleteAnnouncement(id: string) {
    if (!canManageAnnouncements.value) {
      showToast('🛡️ 權限不足：僅總經理、業務經理與產品經理可刪除公司公告')
      return
    }
    const target = announcements.value.find((a) => a.id === id)
    if (!target) return
    announcements.value = announcements.value.filter((a) => a.id !== id)
    appendAuditLog(
      '刪除公司公告',
      target.id,
      `已刪除公告「${target.title}」`,
      'warning'
    )
    showToast(`🗑️ 已刪除公告「${target.title}」`)
  }

  function toggleAnnouncementRead(id: string) {
    const target = announcements.value.find((a) => a.id === id)
    if (!target) return
    if (!Array.isArray(target.readByUserIds)) {
      target.readByUserIds = []
    }
    const uid = currentUser.value.id
    if (target.readByUserIds.includes(uid)) {
      target.readByUserIds = target.readByUserIds.filter((u) => u !== uid)
      showToast('已標記為未讀')
    } else {
      target.readByUserIds = [...target.readByUserIds, uid]
      showToast('✅ 已標記公告為已讀')
    }
  }

  function isAnnouncementRead(ann: Announcement): boolean {
    return isAnnouncementReadByUser(ann, currentUser.value.id)
  }

  function toggleRoleBarCollapsed() {
    isRoleBarCollapsed.value = !isRoleBarCollapsed.value
    try {
      localStorage.setItem(
        STORAGE_ROLE_BAR_COLLAPSED_KEY,
        JSON.stringify(isRoleBarCollapsed.value)
      )
    } catch {
      // 忽略瀏覽器隱私模式儲存限制
    }
  }

  return {
    activeRole,
    isRoleBarCollapsed,
    toggleRoleBarCollapsed,
    activeTab,
    focusedTaskId,
    toastMessage,
    currentTheme,
    currentUser,
    currentPermission,
    hasVaultAccess,
    hasAllChannelsAccess,
    canManageAnnouncements,
    accessibleCustomers,
    userTaskStates,
    productDetailVisibleFields,
    publicProducts,
    warehouses,
    reservations,
    customFieldSchemas,
    visibleCustomFields,
    resolvedProducts,
    dynamicChannelImageSpecs,
    announcements,
    visibleAnnouncements,
    promoCampaigns,
    newProductLaunches,
    tasks,
    customers,
    auditLogs,
    radarAlerts,
    _systemVaultForRuleGuard: financeVaultCosts,
    switchRole,
    toggleTheme,
    isTaskArchived,
    isTaskDeleted,
    navigateToTask,
    showToast,
    appendAuditLog,
    addCustomerChannel,
    toggleProductDetailField,
    togglePriceFreeze,
    createStockReservation,
    releaseReservation,
    submitPriceChange,
    applyExcelDiffRows,
    reviewTask,
    editTask,
    softDeleteTask,
    restoreTask,
    toggleArchiveTask,
    toggleSalesChecklist,
    toggleMilestone,
    toggleCustomerMilestone,
    addCustomerTimelineEntry,
    addCustomerMeetingRecord,
    addCustomFieldSchema,
    updateCustomFieldSchema,
    deleteCustomFieldSchema,
    executeHandover,
    addCompetitorAlert,
    addAnnouncement,
    updateAnnouncement,
    toggleAnnouncementPin,
    deleteAnnouncement,
    toggleAnnouncementRead,
    isAnnouncementRead,
    resetDemoData,
  }
})
