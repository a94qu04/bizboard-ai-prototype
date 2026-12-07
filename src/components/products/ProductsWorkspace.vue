<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Barcode,
  Calculator,
  FileSpreadsheet,
  FileText,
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
import QuoteAndStockModal from '@/components/products/QuoteAndStockModal.vue'
import ReversePricingModal from '@/components/products/ReversePricingModal.vue'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { ProductResolvedView } from '@/types/domain'

const store = useBizBoardStore()

const searchQuery = ref('')
const typeFilter = ref<'all' | 'physical' | 'service' | 'software' | 'bom_bundle'>('all')

const showReverseModal = ref(false)
const showSlicerModal = ref(false)
const showExcelModal = ref(false)

const activeProductModal = ref<{
  product: ProductResolvedView
  mode: 'card' | 'formal' | 'stock'
} | null>(null)

const editingPriceTarget = ref<{ productId: string; price: number } | null>(null)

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

function openProductModal(product: ProductResolvedView, mode: 'card' | 'formal' | 'stock') {
  activeProductModal.value = { product, mode }
}

function startQuickPriceEdit(product: ProductResolvedView) {
  editingPriceTarget.value = {
    productId: product.id,
    price: product.channelPrices.momo ?? product.listPrice,
  }
}

function confirmQuickPriceEdit() {
  if (!editingPriceTarget.value) return
  store.submitPriceChange(
    editingPriceTarget.value.productId,
    'momo',
    editingPriceTarget.value.price,
    '於商品試算表快速調整 Momo 通路價'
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
    <!-- 工具列：搜尋、條碼掃描、三大中台引擎按鈕 -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div class="flex flex-wrap items-center gap-2">
        <div class="relative">
          <Search class="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="搜尋品名、SKU 或 EAN 條碼..."
            class="w-60 rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          @click="simulateBarcodeScan"
        >
          <Barcode class="h-4 w-4 text-indigo-600" />
          模擬 EAN 掃碼
        </button>
        <select
          v-model="typeFilter"
          class="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700"
        >
          <option value="all">全部商品類型</option>
          <option value="physical">實體商品</option>
          <option value="bom_bundle">BOM 組合包</option>
          <option value="service">企業服務</option>
          <option value="software">軟體授權</option>
        </select>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          @click="showReverseModal = true"
        >
          <Calculator class="h-4 w-4" />
          通路逆推計價
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-violet-700"
          @click="showSlicerModal = true"
        >
          <Scissors class="h-4 w-4" />
          長圖連續切片
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
          @click="showExcelModal = true"
        >
          <FileSpreadsheet class="h-4 w-4" />
          Excel 智慧貼上
        </button>
      </div>
    </div>

    <!-- ACL 資安隔離說明條 -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs"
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
          已解鎖 <strong>finance_vault</strong>：目前顯示進貨成本、外幣匯率、毛利底線與 🔒 機密客製欄位（已啟用防拍浮水印與稽核日誌）。
        </span>
        <span v-else>
          目前角色（{{ store.currentUser.roleLabel }}）僅讀取 <strong>public</strong> 區：所有機密成本、毛利底線與 🔒 機密自定義欄位皆已在資料層徹底剔除。
        </span>
      </div>
      <span class="font-mono text-[11px] opacity-75">
        可見客製欄位：{{ productCustomFields.length }} 欄
      </span>
    </div>

    <!-- 核心類試算表 -->
    <div class="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table class="w-full min-w-[1050px] text-left text-xs">
        <thead class="border-b border-slate-200 bg-slate-50 text-slate-600">
          <tr>
            <th class="px-4 py-3 font-semibold">商品主檔 / 規格</th>
            <th class="px-3 py-3 font-semibold">多倉可售 / BOM 短板</th>
            <th class="px-3 py-3 text-right font-semibold">建議牌價</th>
            <th class="px-3 py-3 text-right font-semibold">Momo 通路價</th>
            <th class="px-3 py-3 text-right font-semibold">大華超市價</th>
            <!-- finance_vault 機密欄位區：僅特權角色存在於 DOM -->
            <th
              v-if="store.hasVaultAccess"
              class="bg-amber-50/90 px-3 py-3 text-right font-semibold text-amber-900"
            >
              🔒 機密成本 / 底線
            </th>
            <!-- 動態長出的客製欄位（依 ACL 過濾） -->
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
            class="transition hover:bg-slate-50/80"
            :class="p.isPriceFrozen ? 'bg-sky-50/50' : ''"
          >
            <!-- 商品主檔 -->
            <td class="px-4 py-3.5">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                  {{ p.sku }}
                </span>
                <span
                  class="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                  :class="{
                    'bg-indigo-100 text-indigo-800': p.type === 'bom_bundle',
                    'bg-slate-100 text-slate-700': p.type === 'physical',
                    'bg-teal-100 text-teal-800': p.type === 'service',
                    'bg-violet-100 text-violet-800': p.type === 'software',
                  }"
                >
                  {{ typeLabel(p.type) }}
                </span>
                <span
                  v-if="p.isPriceFrozen"
                  class="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-800"
                >
                  ❄️ 報價已凍結
                </span>
              </div>
              <div class="mt-1 font-bold text-slate-900">{{ p.name }}</div>
              <div class="mt-0.5 text-[11px] text-slate-500">{{ p.specSummary }}</div>
              <div
                v-if="p.nearExpiryBatch"
                class="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900"
              >
                ⚠️ 近效期批號 {{ p.nearExpiryBatch.batchNo }}：剩 {{ p.nearExpiryBatch.daysRemaining }} 天（{{ p.nearExpiryBatch.qty }} {{ p.unit }}）
              </div>
            </td>

            <!-- 庫存 / BOM -->
            <td class="px-3 py-3.5">
              <template v-if="p.type === 'bom_bundle'">
                <div class="font-bold text-indigo-700">
                  最大可售 {{ p.bomMaxBuildableSets }} 組
                </div>
                <div class="text-[11px] text-slate-500">
                  短板：{{ p.bomBottleneckName }}
                </div>
              </template>
              <template v-else-if="p.type === 'physical'">
                <div class="font-bold text-emerald-700">
                  自由可售 {{ p.freeSellablePool }} {{ p.unit }}
                </div>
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

            <!-- 建議牌價 -->
            <td class="px-3 py-3.5 text-right font-mono font-semibold text-slate-700">
              NT$ {{ p.listPrice.toLocaleString() }}
            </td>

            <!-- Momo 通路價（支援點擊快速調價/觸發安全鎖） -->
            <td class="px-3 py-3.5 text-right">
              <div
                v-if="editingPriceTarget && editingPriceTarget.productId === p.id"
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
                title="點擊快速調價（非主管/實習生將自動轉入簽核隔離）"
                class="rounded px-1.5 py-0.5 font-mono font-bold text-indigo-700 hover:bg-indigo-50"
                @click="startQuickPriceEdit(p)"
              >
                NT$ {{ (p.channelPrices.momo ?? p.listPrice).toLocaleString() }}
              </button>
            </td>

            <!-- 大華超市價 -->
            <td class="px-3 py-3.5 text-right font-mono font-semibold text-slate-800">
              NT$ {{ (p.channelPrices.dahua ?? p.listPrice).toLocaleString() }}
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
                <div v-if="p.vault.foreignCurrency" class="text-[10px] text-rose-700">
                  {{ p.vault.foreignCurrency }} {{ p.vault.foreignCost }} @{{ p.vault.currentFxRate }}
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
                  title="一鍵生成手機報價圖卡"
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
    <ReversePricingModal v-if="showReverseModal" @close="showReverseModal = false" />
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
