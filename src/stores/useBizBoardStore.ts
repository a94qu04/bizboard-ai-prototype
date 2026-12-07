import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { DEMO_USERS, ROLE_PERMISSIONS } from '@/config/roles'
import {
  SEED_ANNOUNCEMENTS,
  SEED_AUDIT_LOGS,
  SEED_CUSTOMERS,
  SEED_CUSTOM_FIELDS,
  SEED_PUBLIC_PRODUCTS,
  SEED_RESERVATIONS,
  SEED_TASKS,
  SEED_VAULT_COSTS,
  SEED_WAREHOUSES,
} from '@/config/seedData'
import {
  canAccessVault,
  filterProductVaultRecord,
  filterVisibleFieldSchemas,
} from '@/core/aclFilter'
import {
  calculateBomAvailability,
  calculateProductStockSummary,
} from '@/core/bomInventoryEngine'
import { evaluateSafeFormula, shouldShowCustomField } from '@/core/formulaEngine'
import { calculateMarginPercent } from '@/core/pricingEngine'
import type {
  Announcement,
  AuditLogEntry,
  CustomerAccount,
  CustomFieldSchema,
  ProductCostVault,
  ProductPublic,
  ProductResolvedView,
  RadarAlert,
  RoleId,
  StockReservation,
  TaskItem,
  WarehouseInventory,
  WorkspaceTab,
} from '@/types/domain'

const STORAGE_PUBLIC_KEY = 'bizboard_schema_public_v1'
const STORAGE_VAULT_KEY = 'bizboard_schema_finance_vault_v1'
const STORAGE_ROLE_KEY = 'bizboard_active_role_v1'

interface PublicSchemaSnapshot {
  products: ProductPublic[]
  warehouses: WarehouseInventory[]
  reservations: StockReservation[]
  customFields: CustomFieldSchema[]
  announcements: Announcement[]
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

export const useBizBoardStore = defineStore('bizboard', () => {
  // 當前職級角色（支援即時切換）
  const activeRole = ref<RoleId>(loadJson<RoleId>(STORAGE_ROLE_KEY, 'gm'))
  const activeTab = ref<WorkspaceTab>('radar')
  const toastMessage = ref<string | null>(null)

  // === Schema 1: public（一般營運區）===
  const initialPublic = loadJson<PublicSchemaSnapshot>(STORAGE_PUBLIC_KEY, {
    products: structuredClone(SEED_PUBLIC_PRODUCTS),
    warehouses: structuredClone(SEED_WAREHOUSES),
    reservations: structuredClone(SEED_RESERVATIONS),
    customFields: structuredClone(SEED_CUSTOM_FIELDS),
    announcements: structuredClone(SEED_ANNOUNCEMENTS),
    tasks: structuredClone(SEED_TASKS),
    customers: structuredClone(SEED_CUSTOMERS),
    auditLogs: structuredClone(SEED_AUDIT_LOGS),
  })

  const publicProducts = ref<ProductPublic[]>(initialPublic.products)
  const warehouses = ref<WarehouseInventory[]>(initialPublic.warehouses)
  const reservations = ref<StockReservation[]>(initialPublic.reservations)
  const customFieldSchemas = ref<CustomFieldSchema[]>(initialPublic.customFields)
  const announcements = ref<Announcement[]>(initialPublic.announcements)
  const tasks = ref<TaskItem[]>(initialPublic.tasks)
  const customers = ref<CustomerAccount[]>(initialPublic.customers)
  const auditLogs = ref<AuditLogEntry[]>(initialPublic.auditLogs)

  // === Schema 2: finance_vault（機密保險庫，物理分鍵儲存）===
  const financeVaultCosts = ref<Record<string, ProductCostVault>>(
    loadJson<Record<string, ProductCostVault>>(
      STORAGE_VAULT_KEY,
      structuredClone(SEED_VAULT_COSTS)
    )
  )

  // 自動同步至 LocalStorage 模擬持久化雙 Schema
  watch(
    [
      publicProducts,
      warehouses,
      reservations,
      customFieldSchemas,
      announcements,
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
  })

  // === 權限與當前使用者計算屬性 ===
  const currentUser = computed(() => DEMO_USERS[activeRole.value])
  const currentPermission = computed(() => ROLE_PERMISSIONS[activeRole.value])
  const hasVaultAccess = computed(() => canAccessVault(activeRole.value))

  /**
   * ACL-Before-UI：僅回傳當前角色有權限看見的自定義欄位定義
   */
  const visibleCustomFields = computed(() =>
    filterVisibleFieldSchemas(
      customFieldSchemas.value,
      activeRole.value,
      currentUser.value.id
    )
  )

  /**
   * ACL-Before-UI / ACL-Before-AI：
   * 統一資料解析層，自動結合：
   * - 多倉庫自由可售池 & 業務鎖定庫存
   * - BOM 組合包短板最大可售組數
   * - 角色權限過濾後的 finance_vault 機密成本（無權限者為 undefined）
   * - 動態自定義欄位條件顯示與公式求值
   */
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

      // 計算可見的自定義欄位值（含公式欄位）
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
   * 🚦 紅綠燈待辦雷達：動態彙整所有異常、跟催、效期、返利、沉默客戶與匯率波動
   */
  const radarAlerts = computed<RadarAlert[]>(() => {
    const alerts: RadarAlert[] = []

    // 1. 待簽核 / 實習生安全鎖異常（紅燈/黃燈）
    tasks.value
      .filter((t) => t.status === 'pending')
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

    // 2. 檔期自動恢復原價提醒
    alerts.push({
      id: 'rad-promo-restore',
      level: 'red',
      category: '檔期恢復原價',
      title: 'Momo 雙 12 檔期結束自動恢復原價倒數',
      detail: '12/15 00:00 系統將把「極淨空氣清淨機 Pro」等 2 品項恢復原價，請業務確認窗口回價截圖。',
      actionLabel: '檢視商品價表',
      targetTab: 'products',
      timestamp: '12/15 00:00',
    })

    // 3. 近效期 / 滯銷黃燈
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

    // 4. 匯率波動預警（僅具 finance_vault 權限者顯示精確匯率數字）
    if (hasVaultAccess.value) {
      const airVault = financeVaultCosts.value['p-air']
      if (
        airVault?.lockedFxRate &&
        airVault?.currentFxRate &&
        airVault.currentFxRate > airVault.lockedFxRate * 1.03
      ) {
        alerts.push({
          id: 'rad-fx-jpy',
          level: 'red',
          category: '匯率波動',
          title: `日圓即期匯率 (${airVault.currentFxRate}) 超出鎖定匯率 (${airVault.lockedFxRate}) +5.2%`,
          detail: '極淨空氣清淨機 Pro 預估進貨成本上升約 NT$ 328/台，建議檢視底線價或啟動緊急凍結。',
          actionLabel: '開啟逆推試算',
          targetTab: 'products',
          timestamp: '即時匯率',
        })
      }
    }

    // 5. 年度返利達標進度（綠燈）與沉默客戶（黃燈）
    customers.value.forEach((c) => {
      const pct = Math.round((c.currentRevenueTwd / c.annualTargetTwd) * 100)
      if (pct >= 85) {
        alerts.push({
          id: `rad-reb-${c.id}`,
          level: 'green',
          category: '返利達標',
          title: `${c.name} 年度返利達標率已達 ${pct}%`,
          detail: `目前累計 NT$ ${(c.currentRevenueTwd / 10000).toFixed(0)} 萬，距下一階返利僅差 NT$ ${((c.nextTierThresholdTwd - c.currentRevenueTwd) / 10000).toFixed(0)} 萬，可趁春節衝刺。`,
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

  function appendAuditLog(
    action: string,
    target: string,
    detail: string,
    severity: AuditLogEntry['severity'] = 'info'
  ) {
    const now = new Date()
    const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`

    auditLogs.value.unshift({
      id: `aud-${Date.now()}`,
      timestamp: ts,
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
    if (role !== 'gm' && role !== 'pm' && activeTab.value === 'admin') {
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
    note: string
  ) {
    const prod = publicProducts.value.find((p) => p.id === productId)
    if (!prod) return
    if (prod.isPriceFrozen) {
      showToast('❄️ 商品目前為緊急凍結狀態，禁止修改價格！')
      return
    }

    const oldPrice = prod.channelPrices[channelKey] ?? prod.listPrice

    // 實習生 / 助理 / 業務皆不可直接改價，需進入簽核；主管/PM/GM 可直接更新
    if (!currentPermission.value.canDirectEditPrice) {
      const isSafetyLocked = currentPermission.value.requiresSafetyLockApproval
      tasks.value.unshift({
        id: `task-${Date.now()}`,
        type: 'price_approval',
        title: `${isSafetyLocked ? '【實習生安全鎖】' : ''}${prod.name} (${channelKey}) 調價申請`,
        description: note || `申請將 ${channelKey} 售價由 NT$ ${oldPrice} 調整為 NT$ ${newPrice}`,
        assigneeId: 'u-sm',
        assigneeName: '黃淑芬 (業務經理)',
        creatorId: currentUser.value.id,
        creatorName: `${currentUser.value.name} (${currentUser.value.roleLabel})`,
        status: 'pending',
        priority: isSafetyLocked ? 'amber' : 'red',
        dueAt: '24 小時內',
        slaLabel: isSafetyLocked ? '安全鎖隔離待核' : '待主管簽核',
        productId: prod.id,
        currentPrice: oldPrice,
        proposedPrice: newPrice,
        internSafetyLocked: isSafetyLocked,
      })
      appendAuditLog(
        isSafetyLocked ? '觸發安全鎖隔離' : '提交調價簽核單',
        prod.sku,
        `${channelKey} 售價 ${oldPrice} -> ${newPrice}`,
        isSafetyLocked ? 'warning' : 'info'
      )
      showToast(
        isSafetyLocked
          ? '🛡️ 實習生安全鎖生效：已轉入待主管簽核草稿區'
          : '📨 已送出調價簽核申請至任務中心'
      )
      return
    }

    prod.channelPrices[channelKey] = newPrice
    prod.updatedAt = new Date().toLocaleString('zh-TW', { hour12: false })
    prod.updatedBy = `${currentUser.value.name} (${currentUser.value.roleLabel})`
    appendAuditLog(
      '直接更新通路價格',
      prod.sku,
      `${channelKey} 售價由 NT$ ${oldPrice} 更新為 NT$ ${newPrice}`,
      'info'
    )
    showToast(`✅ 已更新 ${prod.name} (${channelKey}) 售價為 NT$ ${newPrice.toLocaleString()}`)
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
            prod.updatedAt = new Date().toLocaleString('zh-TW', { hour12: false })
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
          updatedAt: new Date().toLocaleString('zh-TW', { hour12: false }),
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

  function reviewTask(taskId: string, decision: 'approved' | 'rejected', note: string) {
    if (!currentPermission.value.canApprovePricing) {
      showToast('權限不足：僅業務經理、PM 或總經理可執行簽核')
      return
    }
    const task = tasks.value.find((t) => t.id === taskId)
    if (!task) return
    task.status = decision
    task.reviewNotes = note || (decision === 'approved' ? '核准執行' : '退回重新評估')

    if (decision === 'approved' && task.productId && task.proposedPrice) {
      const prod = publicProducts.value.find((p) => p.id === task.productId)
      if (prod) {
        prod.channelPrices.dahua = task.proposedPrice
        prod.updatedBy = `${currentUser.value.name} (核准)`
      }
    }

    appendAuditLog(
      decision === 'approved' ? '核准調價任務' : '退回調價任務',
      task.id,
      `${task.title}｜批示：${task.reviewNotes}`,
      'info'
    )
    showToast(decision === 'approved' ? '✅ 已核准並同步最新價格' : '↩️ 已退回該簽核申請')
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

    // 為現有商品塞入範例初始值，讓動態長出的欄位立即可見效果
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

  function updateProductCustomValue(
    productId: string,
    key: string,
    value: string | number,
    isSecret: boolean
  ) {
    if (isSecret) {
      if (!hasVaultAccess.value) {
        showToast('🔒 無權限寫入機密欄位')
        return
      }
      if (financeVaultCosts.value[productId]) {
        financeVaultCosts.value[productId].customSecretValues[key] = value
      }
    } else {
      const prod = publicProducts.value.find((p) => p.id === productId)
      if (prod) {
        prod.customPublicValues[key] = value
      }
    }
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
    publicProducts.value = structuredClone(SEED_PUBLIC_PRODUCTS)
    warehouses.value = structuredClone(SEED_WAREHOUSES)
    reservations.value = structuredClone(SEED_RESERVATIONS)
    customFieldSchemas.value = structuredClone(SEED_CUSTOM_FIELDS)
    announcements.value = structuredClone(SEED_ANNOUNCEMENTS)
    tasks.value = structuredClone(SEED_TASKS)
    customers.value = structuredClone(SEED_CUSTOMERS)
    auditLogs.value = structuredClone(SEED_AUDIT_LOGS)
    financeVaultCosts.value = structuredClone(SEED_VAULT_COSTS)
    showToast('🔄 已重置所有雙 Schema 模擬範例資料')
  }

  return {
    activeRole,
    activeTab,
    toastMessage,
    currentUser,
    currentPermission,
    hasVaultAccess,
    publicProducts,
    warehouses,
    reservations,
    customFieldSchemas,
    visibleCustomFields,
    resolvedProducts,
    announcements,
    tasks,
    customers,
    auditLogs,
    radarAlerts,
    // 僅供 Excel 引擎在系統層檢核紅線底價（不直接暴露給 UI 呈現）
    _systemVaultForRuleGuard: financeVaultCosts,
    switchRole,
    showToast,
    appendAuditLog,
    togglePriceFreeze,
    createStockReservation,
    releaseReservation,
    submitPriceChange,
    applyExcelDiffRows,
    reviewTask,
    toggleSalesChecklist,
    toggleMilestone,
    addCustomFieldSchema,
    updateProductCustomValue,
    executeHandover,
    addCompetitorAlert,
    resetDemoData,
  }
})
