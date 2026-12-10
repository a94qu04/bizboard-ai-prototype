<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  Barcode,
  Calculator,
  FileSpreadsheet,
  FileText,
  Info,
  Lock,
  Scissors,
  Search,
  ShieldAlert,
  Smartphone,
  Snowflake,
  Warehouse,
} from 'lucide-vue-next'
import ExcelDiffModal from '@/components/products/ExcelDiffModal.vue'
import ImageSlicerModal from '@/components/products/ImageSlicerModal.vue'
import ProductDetailModal from '@/components/products/ProductDetailModal.vue'
import QuoteAndStockModal from '@/components/products/QuoteAndStockModal.vue'
import ReversePricingModal from '@/components/products/ReversePricingModal.vue'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { ProductResolvedView } from '@/types/domain'

const store = useBizBoardStore()

const searchQuery = ref('')
const typeFilter = ref<'all' | 'physical' | 'service' | 'software' | 'bom_bundle'>('all')
// 客戶/通路下拉選單：最頂端預設空白選項 "" (-------)、中間為當前使用者有權限檢視的通路、最底部 "all" (全部通路)
const selectedChannelFilter = ref<string>('')

// 切換角色時，若原選定通路已不在管轄範圍內，自動重置回預設空白 (-------)
watch(
  () => store.activeRole,
  () => {
    if (
      selectedChannelFilter.value &&
      selectedChannelFilter.value !== 'all' &&
      !store.accessibleCustomers.some((c) => c.channelKey === selectedChannelFilter.value)
    ) {
      selectedChannelFilter.value = ''
    }
  }
)

const showReverseModal = ref(false)
const reverseInitialProductId = ref<string | undefined>(undefined)
const showSlicerModal = ref(false)
const showExcelModal = ref(false)
const detailModalProduct = ref<ProductResolvedView | null>(null)

const activeProductModal = ref<{
  product: ProductResolvedView
  mode: 'card' | 'formal' | 'stock'
} | null>(null)

const editingPriceTarget = ref<{ productId: string; channelKey: string; price: number } | null>(null)
const tableContainerRef = ref<HTMLElement | null>(null)
const isMobileViewport = ref(typeof window !== 'undefined' ? window.innerWidth < 768 : false)
const tableClientWidth = ref(typeof window !== 'undefined' ? window.innerWidth : 375)
const tableScrollLeft = ref(0)

function syncViewportMetrics() {
  if (typeof window === 'undefined') return
  isMobileViewport.value = window.innerWidth < 768
  if (tableContainerRef.value && tableContainerRef.value.clientWidth > 0) {
    tableClientWidth.value = tableContainerRef.value.clientWidth
  } else {
    tableClientWidth.value = window.innerWidth
  }
}

function handleTableScroll(event: Event) {
  const el = event.target as HTMLElement | null
  if (!el) return
  if (el.clientWidth > 0) {
    tableClientWidth.value = el.clientWidth
  }
  tableScrollLeft.value = el.scrollLeft
}

// 手機小螢幕 (< 768px) 商品名稱欄即時線性寬度：滑多少減多少，下限為可視寬度 10%
const mobileInitialNameWidth = computed(() => Math.round(tableClientWidth.value * 0.42))
const mobileMinNameWidth = computed(() => Math.round(tableClientWidth.value * 0.1))
const currentNameWidth = computed(() =>
  Math.max(mobileMinNameWidth.value, Math.round(mobileInitialNameWidth.value - tableScrollLeft.value))
)
const isMobileNameNarrow = computed(
  () => isMobileViewport.value && currentNameWidth.value < mobileInitialNameWidth.value * 0.78
)
const stickyNameColStyle = computed(() => {
  if (!isMobileViewport.value) return undefined
  const w = `${currentNameWidth.value}px`
  return { width: w, minWidth: w, maxWidth: w }
})

onMounted(() => {
  syncViewportMetrics()
  window.addEventListener('resize', syncViewportMetrics)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', syncViewportMetrics)
})

const displayedChannels = computed(() => {
  // 預設停留在「-------」時，不顯示任何通路專屬價格欄位，僅維持乾淨的商品基礎資訊
  if (!selectedChannelFilter.value) {
    return []
  }
  if (selectedChannelFilter.value === 'all') {
    return store.accessibleCustomers
  }
  const found = store.accessibleCustomers.find(
    (c) => c.channelKey === selectedChannelFilter.value
  )
  return found ? [found] : []
})

const selectedSingleCustomer = computed(() => {
  if (!selectedChannelFilter.value || selectedChannelFilter.value === 'all') return null
  return (
    store.accessibleCustomers.find((c) => c.channelKey === selectedChannelFilter.value) ??
    null
  )
})

const filteredProducts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return store.resolvedProducts.filter((p) => {
    if (typeFilter.value !== 'all' && p.type !== typeFilter.value) return false
    if (!q) return true
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.ean.includes(q) ||
      p.category.toLowerCase().includes(q)
    )
  })
})

const productCustomFields = computed(() =>
  store.visibleCustomFields.filter((f) => f.targetEntity === 'product')
)

function simulateBarcodeScan() {
  searchQuery.value = '4710888002026'
  store.showToast('📷 EAN 條碼掃描成功：4710888002026（高濃度葉黃素膠囊）')
}

function openReverseForChannel(productId?: string) {
  reverseInitialProductId.value = productId
  showReverseModal.value = true
}

function openProductModal(product: ProductResolvedView, mode: 'card' | 'formal' | 'stock') {
  activeProductModal.value = { product, mode }
}

function startQuickPriceEdit(product: ProductResolvedView, channelKey: string) {
  editingPriceTarget.value = {
    productId: product.id,
    channelKey,
    price: product.channelPrices[channelKey] ?? product.listPrice,
  }
}

function confirmQuickPriceEdit() {
  if (!editingPriceTarget.value) return
  store.submitPriceChange(
    editingPriceTarget.value.productId,
    editingPriceTarget.value.channelKey,
    editingPriceTarget.value.price,
    '於商品試算表快速調整通路價'
  )
  editingPriceTarget.value = null
}

function typeLabel(type: ProductResolvedView['type']): string {
  const map: Record<ProductResolvedView['type'], string> = {
    physical: '實體商品',
    service: '企業服務',
    software: '軟體授權',
    bom_bundle: 'BOM 組合包',
  }
  return map[type]
}
</script>

<template>
  <div class="space-y-4">
    <!-- 工具列：手機版單排整合（搜尋欄 + 條碼圖示 + 客戶/通路下拉），功能按鈕精簡至四字以內 -->
    <div class="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-3 md:p-4">
      <div class="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
        <!-- 手機小螢幕 (< 768px) 嚴格單排整合：搜尋欄 + 條碼 Icon + 客戶/通路下拉選單 -->
        <div class="flex w-full flex-nowrap items-center gap-1.5 md:w-auto md:gap-2">
          <div class="relative min-w-0 flex-1 md:flex-initial">
            <Search class="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400 md:left-3" />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="搜尋品名、SKU、EAN..."
              class="w-full rounded-lg border border-slate-300 py-2 pl-8 pr-2 text-xs focus:border-indigo-500 focus:outline-none md:w-48 md:pl-9 md:pr-3"
            />
          </div>

          <button
            type="button"
            title="EAN 條碼掃描"
            aria-label="EAN 條碼掃描"
            class="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-slate-50 p-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 md:px-2.5 md:py-2"
            @click="simulateBarcodeScan"
          >
            <Barcode class="h-4 w-4 text-indigo-600" />
            <span class="hidden md:inline">掃碼</span>
          </button>

          <!-- 客戶 / 通路清單下拉選單（依使用者管轄權限過濾；預設 ------- 不顯示通路價） -->
          <div class="flex shrink-0 items-center gap-1.5">
            <label class="hidden text-xs font-bold text-slate-600 md:inline">客戶 / 通路：</label>
            <select
              v-model="selectedChannelFilter"
              aria-label="客戶或通路篩選"
              class="max-w-[116px] truncate rounded-lg border border-indigo-300 bg-indigo-50/50 px-2 py-2 text-xs font-semibold text-indigo-950 focus:border-indigo-500 focus:outline-none md:max-w-none md:px-2.5"
            >
              <option value="">-------</option>
              <option
                v-for="c in store.accessibleCustomers"
                :key="c.id"
                :value="c.channelKey"
              >
                {{ c.name }}
              </option>
              <option v-if="store.accessibleCustomers.length > 0" value="all">
                {{ store.hasAllChannelsAccess ? '全部通路（All）' : '全部負責通路（All）' }}
              </option>
            </select>
          </div>
        </div>

        <select
          v-model="typeFilter"
          class="hidden rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 md:block"
        >
          <option value="all">全部類型</option>
          <option value="physical">實體商品</option>
          <option value="bom_bundle">BOM 組合包</option>
          <option value="service">企業服務</option>
          <option value="software">軟體授權</option>
        </select>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 md:gap-2">
        <select
          v-model="typeFilter"
          aria-label="商品類型篩選"
          class="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 md:hidden"
        >
          <option value="all">全部類型</option>
          <option value="physical">實體商品</option>
          <option value="bom_bundle">BOM 組合包</option>
          <option value="service">企業服務</option>
          <option value="software">軟體授權</option>
        </select>
        <button
          type="button"
          :title="selectedSingleCustomer ? `帶入「${selectedSingleCustomer.name}」逆推試算` : '通路逆推計價'"
          class="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 md:gap-1.5 md:px-3 md:py-2"
          @click="openReverseForChannel()"
        >
          <Calculator class="h-3.5 w-3.5 md:h-4 md:w-4" />
          逆推計價
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-violet-700 md:gap-1.5 md:px-3 md:py-2"
          @click="showSlicerModal = true"
        >
          <Scissors class="h-3.5 w-3.5 md:h-4 md:w-4" />
          圖片裁切
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 md:gap-1.5 md:px-3 md:py-2"
          @click="showExcelModal = true"
        >
          <FileSpreadsheet class="h-3.5 w-3.5 md:h-4 md:w-4" />
          Excel貼上
        </button>
      </div>
    </div>

    <!-- 若選定單一通路，顯示通路扣點摘要與快捷提示 -->
    <div
      v-if="selectedSingleCustomer"
      class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs text-indigo-950"
    >
      <div>
        <strong>已鎖定通路：{{ selectedSingleCustomer.name }}</strong>
        （預設回饋 {{ selectedSingleCustomer.defaultRebatePercent }}% ｜ 後扣 {{ selectedSingleCustomer.defaultBackendFeePercent }}% ｜ 退貨率 {{ selectedSingleCustomer.defaultReturnRatePercent }}% ｜ 負責：{{ selectedSingleCustomer.ownerName }}）
      </div>
      <button
        type="button"
        class="rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
        @click="openReverseForChannel()"
      >
        一鍵帶入逆推計價試算器
      </button>
    </div>

    <!-- ACL 資安隔離說明條 -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2 text-xs"
      :class="
        store.hasVaultAccess
          ? 'border-amber-300 bg-amber-50 text-amber-900'
          : 'border-emerald-200 bg-emerald-50 text-emerald-900'
      "
    >
      <div class="flex items-center gap-2 font-medium">
        <ShieldAlert v-if="store.hasVaultAccess" class="h-4 w-4 text-amber-600" />
        <Lock v-else class="h-4 w-4 text-emerald-600" />
        <span v-if="store.hasVaultAccess">
          已解鎖 <strong>finance_vault</strong>：目前顯示進貨成本、毛利底線與 🔒 機密客製欄位。
        </span>
        <span v-else>
          目前角色（{{ store.currentUser.roleLabel }}）僅讀取 <strong>public</strong> 區：所有機密成本與 🔒 機密欄位已於資料層徹底剔除。
        </span>
      </div>
      <span class="text-[11px] opacity-75">提示：點擊任一「商品主檔 / 規格」可開啟完整產品資訊彈窗</span>
    </div>

    <!-- 核心類試算表（手機 < 768px 監聽 @scroll：商品名稱欄隨手指滑動線性漸進縮窄，下限 10%，列高嚴格鎖定） -->
    <div
      ref="tableContainerRef"
      class="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm"
      @scroll.passive="handleTableScroll"
    >
      <table class="w-full min-w-[1020px] text-left text-xs">
        <thead class="border-b border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            <th
              class="sticky left-0 z-20 overflow-hidden bg-slate-50 font-semibold md:static md:w-auto md:min-w-0 md:max-w-none md:border-r-0 md:px-4 md:py-3 md:shadow-none"
              :style="stickyNameColStyle"
              :class="[
                tableScrollLeft > 0
                  ? 'border-r border-slate-200 shadow-[2px_0_6px_-3px_rgba(15,23,42,0.18)]'
                  : '',
                isMobileNameNarrow ? 'px-1 py-2.5' : 'px-3 py-3',
              ]"
            >
              <span v-if="isMobileNameNarrow" class="block truncate text-[10px] leading-tight md:hidden">品名</span>
              <span :class="isMobileNameNarrow ? 'hidden md:inline' : 'block truncate md:inline'">
                商品主檔 / 規格（點擊開彈窗）
              </span>
            </th>
            <th class="px-3 py-3 font-semibold">多倉可售 / BOM 短板</th>
            <th class="px-3 py-3 text-right font-semibold">建議牌價</th>
            <th
              v-for="ch in displayedChannels"
              :key="ch.id"
              class="px-3 py-3 text-right font-semibold text-indigo-900"
            >
              {{ ch.name }}
            </th>
            <th
              v-if="store.hasVaultAccess"
              class="bg-amber-50/90 px-3 py-3 text-right font-semibold text-amber-900"
            >
              🔒 機密成本 / 底線
            </th>
            <th
              v-for="cf in productCustomFields"
              :key="cf.id"
              class="px-3 py-3 font-semibold"
              :class="cf.isSecret ? 'bg-amber-50/90 text-amber-900' : 'text-indigo-800'"
            >
              {{ cf.isSecret ? '🔒 ' : '✨ ' }}{{ cf.label }}
            </th>
            <th class="px-4 py-3 text-right font-semibold">操作 / 凍結</th>
          </tr>
        </thead>

        <tbody class="divide-y divide-slate-100">
          <tr
            v-for="p in filteredProducts"
            :key="p.id"
            class="h-[76px] transition hover:bg-slate-50/80 md:h-auto"
            :class="p.isPriceFrozen ? 'bg-sky-50/50' : ''"
          >
            <!-- 商品主檔（手機 < 768px：跟隨手指線性漸進縮窄至最低 10%，解除行數限制依固定列高自然換行溢出截斷） -->
            <td
              class="sticky left-0 z-10 h-[76px] max-h-[76px] overflow-hidden align-middle md:static md:h-auto md:max-h-none md:w-auto md:min-w-0 md:max-w-none md:border-r-0 md:px-4 md:py-3.5 md:shadow-none"
              :style="stickyNameColStyle"
              :class="[
                p.isPriceFrozen ? 'bg-sky-50 dark:bg-sky-950' : 'bg-white',
                tableScrollLeft > 0
                  ? 'border-r border-slate-200 shadow-[2px_0_6px_-3px_rgba(15,23,42,0.18)]'
                  : '',
                isMobileNameNarrow ? 'px-1 py-1' : 'px-3 py-1.5',
              ]"
            >
              <button
                type="button"
                class="group flex h-[64px] max-h-[64px] w-full flex-col justify-center overflow-hidden text-left md:block md:h-auto md:max-h-none md:overflow-visible"
                :title="p.name"
                @click="detailModalProduct = p"
              >
                <div
                  class="flex-wrap items-center gap-1.5"
                  :class="isMobileNameNarrow ? 'hidden md:flex' : 'flex'"
                >
                  <span class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                    {{ p.sku }}
                  </span>
                  <span class="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                    {{ typeLabel(p.type) }}
                  </span>
                  <span
                    v-if="p.isPriceFrozen"
                    class="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800"
                  >
                    ❄️ 報價已凍結
                  </span>
                </div>
                <div
                  class="flex max-h-full items-center gap-1 overflow-hidden font-bold text-slate-900 group-hover:text-indigo-600 md:mt-1 md:max-h-none md:overflow-visible"
                  :class="isMobileNameNarrow ? 'mt-0' : 'mt-1'"
                >
                  <span
                    :class="
                      isMobileNameNarrow
                        ? 'block max-h-full w-full overflow-hidden break-words [overflow-wrap:anywhere] text-[10px] leading-tight md:max-h-none md:overflow-visible md:text-xs md:leading-normal'
                        : 'block max-h-full w-full overflow-hidden break-words text-xs leading-snug md:max-h-none md:overflow-visible'
                    "
                  >
                    {{ p.name }}
                  </span>
                  <Info
                    class="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-indigo-600"
                    :class="isMobileNameNarrow ? 'hidden md:inline-block' : 'inline-block'"
                  />
                </div>
                <div
                  class="mt-0.5 truncate text-[11px] text-slate-500 md:whitespace-normal"
                  :class="isMobileNameNarrow ? 'hidden md:block' : 'block'"
                >
                  {{ p.specSummary }}
                </div>
                <div
                  v-if="p.nearExpiryBatch"
                  class="mt-1 truncate rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900"
                  :class="isMobileNameNarrow ? 'hidden md:inline-block' : 'inline-block max-w-full'"
                >
                  ⚠️ 近效期 {{ p.nearExpiryBatch.batchNo }}：剩 {{ p.nearExpiryBatch.daysRemaining }} 天
                </div>
              </button>
            </td>

            <!-- 庫存 / BOM -->
            <td class="px-3 py-3.5">
              <template v-if="p.type === 'bom_bundle'">
                <div class="font-bold text-indigo-700">最大可售 {{ p.bomMaxBuildableSets }} 組</div>
                <div class="text-[11px] text-slate-500">短板：{{ p.bomBottleneckName }}</div>
              </template>
              <template v-else-if="p.type === 'physical'">
                <div class="font-bold text-emerald-700">自由可售 {{ p.freeSellablePool }} {{ p.unit }}</div>
                <div class="text-[11px] text-slate-500">
                  總現貨 {{ p.totalOnHand }} ｜ 業務鎖定 {{ p.totalReserved }}
                </div>
                <button
                  type="button"
                  class="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                  @click="openProductModal(p, 'stock')"
                >
                  <Warehouse class="h-3 w-3" />
                  查多倉 / 申請鎖定
                </button>
              </template>
              <template v-else>
                <span class="text-slate-400">數位 / 服務型無限量</span>
              </template>
            </td>

            <td class="px-3 py-3.5 text-right font-mono font-semibold text-slate-700">
              NT$ {{ p.listPrice.toLocaleString() }}
            </td>

            <!-- 動態通路價欄 -->
            <td v-for="ch in displayedChannels" :key="ch.id" class="px-3 py-3.5 text-right">
              <div
                v-if="
                  editingPriceTarget &&
                  editingPriceTarget.productId === p.id &&
                  editingPriceTarget.channelKey === ch.channelKey
                "
                class="flex items-center justify-end gap-1"
              >
                <input
                  v-model.number="editingPriceTarget.price"
                  type="number"
                  class="w-20 rounded border border-indigo-400 px-1.5 py-1 text-right font-mono text-xs"
                />
                <button
                  type="button"
                  class="rounded bg-indigo-600 px-2 py-1 text-[10px] font-bold text-white"
                  @click="confirmQuickPriceEdit"
                >
                  存
                </button>
              </div>
              <button
                v-else
                type="button"
                title="點擊快速調價（非主管將自動送簽）"
                class="rounded px-1.5 py-0.5 font-mono font-bold text-indigo-700 hover:bg-indigo-50"
                @click="startQuickPriceEdit(p, ch.channelKey)"
              >
                NT$ {{ (p.channelPrices[ch.channelKey] ?? p.listPrice).toLocaleString() }}
              </button>
            </td>

            <!-- finance_vault 機密成本與毛利 -->
            <td v-if="store.hasVaultAccess" class="bg-amber-50/40 px-3 py-3.5 text-right">
              <template v-if="p.vault">
                <div class="font-mono font-bold text-amber-950">
                  成本 NT$ {{ p.vault.baseCostTwd.toLocaleString() }}
                </div>
                <div class="text-[11px] text-amber-800">
                  底線 NT$ {{ p.vault.floorPriceTwd.toLocaleString() }}（毛利 {{ p.effectiveMarginPercent }}%）
                </div>
              </template>
            </td>

            <!-- 動態客製欄位值 -->
            <td
              v-for="cf in productCustomFields"
              :key="cf.id"
              class="px-3 py-3.5"
              :class="cf.isSecret ? 'bg-amber-50/40 font-mono text-amber-900' : 'text-slate-700'"
            >
              {{ p.computedCustomValues[cf.key] ?? '—' }}
            </td>

            <!-- 操作按鈕 -->
            <td class="px-4 py-3.5 text-right">
              <div class="flex items-center justify-end gap-1">
                <button
                  type="button"
                  title="一鍵帶入逆推試算"
                  class="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                  @click="openReverseForChannel(p.id)"
                >
                  <Calculator class="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="手機報價圖卡"
                  class="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                  @click="openProductModal(p, 'card')"
                >
                  <Smartphone class="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="正式報價單預覽"
                  class="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700"
                  @click="openProductModal(p, 'formal')"
                >
                  <FileText class="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="緊急凍結報價開關"
                  class="rounded-lg border p-1.5 transition"
                  :class="
                    p.isPriceFrozen
                      ? 'border-sky-400 bg-sky-100 text-sky-800'
                      : 'border-slate-200 text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                  "
                  @click="store.togglePriceFreeze(p.id)"
                >
                  <Snowflake class="h-3.5 w-3.5" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 各功能 Modal -->
    <ProductDetailModal
      v-if="detailModalProduct"
      :product="detailModalProduct"
      @close="detailModalProduct = null"
    />
    <ReversePricingModal
      v-if="showReverseModal"
      :initial-channel-key="selectedChannelFilter"
      :initial-product-id="reverseInitialProductId"
      @close="showReverseModal = false"
    />
    <ImageSlicerModal v-if="showSlicerModal" @close="showSlicerModal = false" />
    <ExcelDiffModal v-if="showExcelModal" @close="showExcelModal = false" />
    <QuoteAndStockModal
      v-if="activeProductModal"
      :product="activeProductModal.product"
      :initial-mode="activeProductModal.mode"
      @close="activeProductModal = null"
    />
  </div>
</template>
