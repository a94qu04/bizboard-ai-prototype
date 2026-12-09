<script setup lang="ts">
import { computed, ref } from 'vue'
import { FileText, Lock, Share2, Smartphone, Unlock, X } from 'lucide-vue-next'
import { messagingAdapter } from '@/adapters/messagingAdapter'
import { WAREHOUSE_LIST } from '@/config/channels'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { ProductResolvedView } from '@/types/domain'

const props = defineProps<{
  product: ProductResolvedView
  initialMode: 'card' | 'formal' | 'stock'
}>()
const emit = defineEmits<{ close: [] }>()

const store = useBizBoardStore()
const mode = ref<'card' | 'formal' | 'stock'>(props.initialMode)

// 庫存鎖定表單
const warehouseId = ref<string>('wh-hq')
const quantity = ref<number>(5)
const customerName = ref<string>('大華超市')
const hours = ref<number>(48)
const errorMsg = ref<string>('')

const productWarehouses = computed(() =>
  store.warehouses.filter((w) => w.productId === props.product.id)
)

const productReservations = computed(() =>
  store.reservations.filter((r) => r.productId === props.product.id && r.status === 'active')
)

function remainingHours(iso: string): string {
  const diff = Date.parse(iso) - Date.now()
  if (diff <= 0) return '已到期'
  const hrs = Math.floor(diff / 3600000)
  return `剩 ${hrs} 小時自動釋放`
}

function submitReserve() {
  errorMsg.value = ''
  const wh = WAREHOUSE_LIST.find((w) => w.id === warehouseId.value)
  const res = store.createStockReservation({
    productId: props.product.id,
    warehouseId: warehouseId.value,
    warehouseName: wh?.name ?? '公司總倉',
    quantity: quantity.value,
    customerName: customerName.value,
    hours: hours.value,
  })
  if (!res.ok) {
    errorMsg.value = res.message
  }
}

async function handleShareCard() {
  const text = `【${props.product.name}】\nSKU：${props.product.sku}\n建議售價：NT$ ${props.product.listPrice.toLocaleString()}\n大華專案價：NT$ ${(props.product.channelPrices.dahua ?? props.product.listPrice).toLocaleString()}\n規格：${props.product.specSummary}`
  const status = await messagingAdapter.shareQuoteCard(`BizBoard 報價圖卡 - ${props.product.name}`, text)
  store.showToast(status === 'shared' ? '📱 已透過系統分享報價圖卡' : '📋 已複製報價圖卡文案至剪貼簿')
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm sm:p-6">
    <div class="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-600 dark:bg-[#1E293B]">
      <div class="relative z-20 flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-600 dark:bg-slate-800">
        <div class="min-w-0">
          <h3 class="truncate text-base font-bold text-slate-900 dark:text-slate-50">{{ product.name }}</h3>
          <p class="font-mono text-xs text-slate-500 dark:text-slate-300">SKU: {{ product.sku }} ｜ EAN: {{ product.ean }}</p>
        </div>
        <button
          type="button"
          class="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          @click="emit('close')"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <!-- 模式切換 -->
      <div class="flex shrink-0 flex-wrap gap-2 border-b border-slate-200 bg-slate-50 px-6 py-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-[#131B2E]">
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg px-3 py-1.5"
          :class="mode === 'card' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'"
          @click="mode = 'card'"
        >
          <Smartphone class="h-3.5 w-3.5" />
          手機報價圖卡
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg px-3 py-1.5"
          :class="mode === 'formal' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'"
          @click="mode = 'formal'"
        >
          <FileText class="h-3.5 w-3.5" />
          正式報價單預覽
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg px-3 py-1.5"
          :class="mode === 'stock' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'"
          @click="mode = 'stock'"
        >
          <Lock class="h-3.5 w-3.5" />
          多倉庫與鎖定庫存
        </button>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto p-6">
        <!-- 1. 手機端報價圖卡 -->
        <div v-if="mode === 'card'" class="flex flex-col items-center">
          <div class="w-80 overflow-hidden rounded-3xl border-4 border-slate-900 bg-gradient-to-b from-indigo-600 via-indigo-700 to-slate-900 p-5 text-white shadow-xl">
            <div class="flex items-center justify-between text-[11px] text-indigo-200">
              <span>智能佈告 官方報價卡</span>
              <span>有效期限 7 天</span>
            </div>
            <div class="mt-4 rounded-2xl bg-white/10 p-4 backdrop-blur">
              <div class="text-xs text-indigo-200">{{ product.category }}</div>
              <div class="mt-1 text-lg font-bold leading-snug">{{ product.name }}</div>
              <p class="mt-2 text-xs text-indigo-100/90">{{ product.specSummary }}</p>
            </div>
            <div class="mt-4 grid grid-cols-2 gap-2 text-center">
              <div class="rounded-xl bg-white/10 p-2.5">
                <div class="text-[10px] text-indigo-200">建議售價</div>
                <div class="text-sm font-bold line-through opacity-80">NT$ {{ product.listPrice.toLocaleString() }}</div>
              </div>
              <div class="rounded-xl bg-emerald-400/20 p-2.5 ring-1 ring-emerald-300/40">
                <div class="text-[10px] text-emerald-200">專案報價 (含稅)</div>
                <div class="text-base font-extrabold text-emerald-300">
                  NT$ {{ (product.channelPrices.dahua ?? product.listPrice).toLocaleString() }}
                </div>
              </div>
            </div>
            <div class="mt-4 flex items-center justify-between border-t border-white/15 pt-3 text-[11px] text-indigo-200">
              <span>業務窗口：{{ store.currentUser.name }}</span>
              <span>{{ store.currentUser.email }}</span>
            </div>
          </div>

          <button
            type="button"
            class="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            @click="handleShareCard"
          >
            <Share2 class="h-4 w-4" />
            一鍵分享 / 複製報價圖卡
          </button>
        </div>

        <!-- 2. 正式報價單預覽 -->
        <div v-else-if="mode === 'formal'" class="space-y-4">
          <div class="rounded-xl border border-slate-300 p-5 text-xs">
            <div class="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div class="text-lg font-bold text-slate-900">正式報價單 QUOTATION</div>
                <div class="text-slate-500">單號：QT-20261207-{{ product.sku }}（附客戶開信已讀追蹤碼）</div>
              </div>
              <div class="text-right text-slate-600">
                <div>報價人員：{{ store.currentUser.name }}</div>
                <div>日期：2026-12-07</div>
              </div>
            </div>
            <table class="mt-4 w-full text-left">
              <thead class="bg-slate-100 text-slate-600">
                <tr>
                  <th class="p-2">品號</th>
                  <th class="p-2">品名與規格</th>
                  <th class="p-2 text-right">建議售價</th>
                  <th class="p-2 text-right">專案含稅價</th>
                </tr>
              </thead>
              <tbody>
                <tr class="border-b border-slate-100">
                  <td class="p-2 font-mono">{{ product.sku }}</td>
                  <td class="p-2">
                    <div class="font-semibold">{{ product.name }}</div>
                    <div class="text-slate-500">{{ product.specSummary }}</div>
                  </td>
                  <td class="p-2 text-right">NT$ {{ product.listPrice.toLocaleString() }}</td>
                  <td class="p-2 text-right font-bold text-indigo-700">
                    NT$ {{ (product.channelPrices.b2b ?? product.listPrice).toLocaleString() }}
                  </td>
                </tr>
              </tbody>
            </table>
            <div class="mt-4 text-[11px] text-slate-500">
              ※ 本報價單不含任何公司內部成本資訊（受雙 Schema ACL 保護），報價有效期限 14 日。
            </div>
          </div>
          <div class="flex justify-end gap-2">
            <button
              type="button"
              class="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              @click="store.showToast('📄 已匯出正式報價單 PDF 並啟用 Read Receipt 已讀追蹤')"
            >
              下載正式報價單 (PDF)
            </button>
          </div>
        </div>

        <!-- 3. 多倉庫與業務鎖定庫存 -->
        <div v-else class="space-y-4">
          <div v-if="product.type !== 'physical'" class="rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
            <template v-if="product.type === 'bom_bundle'">
              此商品為 <strong>跨供應商 BOM 組合包</strong>，系統已自動依子商品「自由可售池」短板算出最大可售組數：
              <strong class="text-indigo-700">{{ product.bomMaxBuildableSets }} 組</strong>（短板瓶頸：{{ product.bomBottleneckName }}）。請直接鎖定子商品庫存。
            </template>
            <template v-else>
              此商品為數位授權 / 企業服務類型，無實體倉庫庫存限制。
            </template>
          </div>

          <template v-else>
            <div class="grid grid-cols-3 gap-3 text-center text-xs">
              <div v-for="w in productWarehouses" :key="w.id" class="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div class="font-semibold text-slate-700">{{ w.warehouseName }}</div>
                <div class="mt-1 text-xl font-bold text-slate-900">{{ w.totalOnHand }} {{ product.unit }}</div>
                <div class="text-[11px] text-slate-500">安全庫存：{{ w.safetyStock }}</div>
              </div>
            </div>

            <!-- 線上申請鎖定 -->
            <div class="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
              <div class="text-xs font-bold text-indigo-900">🔒 線上申請業務鎖定庫存</div>
              <div class="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div>
                  <label class="text-slate-600">倉庫</label>
                  <select v-model="warehouseId" class="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5">
                    <option v-for="w in WAREHOUSE_LIST" :key="w.id" :value="w.id">{{ w.name }}</option>
                  </select>
                </div>
                <div>
                  <label class="text-slate-600">客戶名稱</label>
                  <input v-model="customerName" type="text" class="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5" />
                </div>
                <div>
                  <label class="text-slate-600">鎖定數量</label>
                  <input v-model.number="quantity" type="number" min="1" class="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5" />
                </div>
                <div>
                  <label class="text-slate-600">保留時數</label>
                  <input v-model.number="hours" type="number" min="1" max="168" class="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1.5" />
                </div>
              </div>
              <p v-if="errorMsg" class="mt-2 text-xs font-semibold text-rose-600">{{ errorMsg }}</p>
              <button
                type="button"
                class="mt-3 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                @click="submitReserve"
              >
                確認鎖定庫存
              </button>
            </div>

            <!-- 目前有效鎖定清單 -->
            <div>
              <div class="mb-2 text-xs font-bold text-slate-700">目前有效鎖定清單（含到期倒數）</div>
              <div v-if="productReservations.length === 0" class="text-xs text-slate-400">尚無業務鎖定紀錄</div>
              <div v-else class="space-y-2">
                <div
                  v-for="r in productReservations"
                  :key="r.id"
                  class="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span class="font-bold text-slate-900">{{ r.salesUserName }}</span>
                    為【{{ r.customerName }}】於 {{ r.warehouseName }} 鎖定
                    <strong class="text-indigo-700">{{ r.quantity }} {{ product.unit }}</strong>
                    <span class="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                      {{ remainingHours(r.expiresAt) }}
                    </span>
                  </div>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    @click="store.releaseReservation(r.id)"
                  >
                    <Unlock class="h-3 w-3" />
                    釋放
                  </button>
                </div>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
