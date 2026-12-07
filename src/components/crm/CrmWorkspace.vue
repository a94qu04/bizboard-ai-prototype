<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AlertOctagon,
  Clock,
  Handshake,
  PlusCircle,
  Send,
  ShoppingCart,
} from 'lucide-vue-next'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const store = useBizBoardStore()
const selectedCustId = ref<string>(store.customers[0]?.id ?? '')
const showSelfOrderPreview = ref(false)
const showCompForm = ref(false)

const compForm = ref({
  competitorName: '',
  productName: '極淨空氣清淨機同級品',
  competitorPrice: 10900,
  ourPrice: 12500,
  channel: '門市 DM',
  note: '',
})

const selfOrderQty = ref<Record<string, number>>({
  'p-air': 5,
  'p-lutein': 20,
  'p-bom': 10,
})

const activeCustomer = computed(
  () => store.customers.find((c) => c.id === selectedCustId.value) ?? store.customers[0]
)

const rebateProgressPercent = computed(() => {
  if (!activeCustomer.value) return 0
  return Math.min(
    100,
    Math.round(
      (activeCustomer.value.currentRevenueTwd / activeCustomer.value.annualTargetTwd) * 100
    )
  )
})

function submitCompetitor() {
  if (!activeCustomer.value || !compForm.value.competitorName.trim()) return
  store.addCompetitorAlert(activeCustomer.value.id, { ...compForm.value })
  compForm.value.competitorName = ''
  compForm.value.note = ''
  showCompForm.value = false
}

function submitSelfOrder() {
  store.showToast(
    `🛒 客戶端自助補貨單已送出（${activeCustomer.value?.name}），系統已自動通知負責業務 ${activeCustomer.value?.ownerName}`
  )
  showSelfOrderPreview.value = false
}
</script>

<template>
  <div class="grid grid-cols-1 gap-6 lg:grid-cols-4">
    <!-- 左側客戶清單 -->
    <aside class="space-y-2.5 lg:col-span-1">
      <div class="flex items-center gap-2 px-1 text-sm font-bold text-slate-900">
        <Handshake class="h-4 w-4 text-indigo-600" />
        重點通路客戶檔案
      </div>
      <button
        v-for="c in store.customers"
        :key="c.id"
        type="button"
        class="w-full rounded-2xl border p-4 text-left transition"
        :class="
          activeCustomer?.id === c.id
            ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-100'
            : 'border-slate-200 bg-white hover:bg-slate-50'
        "
        @click="selectedCustId = c.id"
      >
        <div class="flex items-center justify-between gap-2">
          <span class="text-sm font-bold text-slate-900">{{ c.name }}</span>
          <span
            v-if="c.silentDays >= 14"
            class="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800"
          >
            沉默 {{ c.silentDays }} 天
          </span>
        </div>
        <div class="mt-1 text-xs text-slate-500">
          {{ c.channelType }} · 負責：{{ c.ownerName }}
        </div>
        <div class="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            class="h-full rounded-full bg-indigo-600"
            :style="{ width: `${Math.min(100, Math.round((c.currentRevenueTwd / c.annualTargetTwd) * 100))}%` }"
          />
        </div>
        <div class="mt-1 flex justify-between text-[11px] text-slate-600">
          <span>返利進度 {{ Math.round((c.currentRevenueTwd / c.annualTargetTwd) * 100) }}%</span>
          <span>級距 {{ c.rebateTierPercent }}%</span>
        </div>
      </button>
    </aside>

    <!-- 右側客戶詳情 -->
    <div v-if="activeCustomer" class="space-y-5 lg:col-span-3">
      <!-- 年度返利進度卡 -->
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-slate-900">{{ activeCustomer.name }}</h2>
            <p class="text-xs text-slate-500">
              {{ activeCustomer.channelType }} ｜ 負責業務：{{ activeCustomer.ownerName }} ｜ 合約到期：{{ activeCustomer.contractEnd }}
            </p>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            @click="showSelfOrderPreview = !showSelfOrderPreview"
          >
            <ShoppingCart class="h-4 w-4" />
            {{ showSelfOrderPreview ? '關閉自助補貨表單' : '預覽客戶端自助補貨微表單' }}
          </button>
        </div>

        <div class="mt-4 rounded-xl bg-slate-50 p-4">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span class="font-bold text-slate-700">🏆 年度返利達標進度條</span>
            <span class="font-mono font-bold text-indigo-700">
              NT$ {{ activeCustomer.currentRevenueTwd.toLocaleString() }} / NT$ {{ activeCustomer.annualTargetTwd.toLocaleString() }} ({{ rebateProgressPercent }}%)
            </span>
          </div>
          <div class="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              class="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all"
              :style="{ width: `${rebateProgressPercent}%` }"
            />
          </div>
          <div class="mt-2 flex justify-between text-[11px] text-slate-500">
            <span>現行返利級距：{{ activeCustomer.rebateTierPercent }}%</span>
            <span>
              距下一階門檻尚差 NT$ {{ Math.max(0, activeCustomer.nextTierThresholdTwd - activeCustomer.currentRevenueTwd).toLocaleString() }}
            </span>
          </div>
        </div>

        <!-- 客戶端免下載自助補貨微表單預覽 -->
        <div
          v-if="showSelfOrderPreview"
          class="mt-4 rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 p-4"
        >
          <div class="flex items-center justify-between">
            <div class="text-xs font-bold text-indigo-900">
              📱 客戶端免登入自助補貨微表單預覽（可透過專屬加密連結傳給 {{ activeCustomer.name }}）
            </div>
          </div>
          <div class="mt-3 space-y-2">
            <div
              v-for="p in store.resolvedProducts.filter((x) => x.type === 'physical' || x.type === 'bom_bundle')"
              :key="p.id"
              class="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs shadow-sm"
            >
              <div>
                <div class="font-semibold text-slate-900">{{ p.name }}</div>
                <div class="text-[11px] text-slate-500">
                  貴司合約價：NT$ {{ (p.channelPrices.dahua ?? p.listPrice).toLocaleString() }} / {{ p.unit }}
                </div>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-slate-500">補貨量</span>
                <input
                  v-model.number="selfOrderQty[p.id]"
                  type="number"
                  min="0"
                  class="w-16 rounded border border-slate-300 px-2 py-1 text-right font-mono"
                />
              </div>
            </div>
          </div>
          <button
            type="button"
            class="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            @click="submitSelfOrder"
          >
            <Send class="h-3.5 w-3.5" />
            模擬客戶送出補貨單
          </button>
        </div>
      </section>

      <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
        <!-- 議價與拜訪時間軸 -->
        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Clock class="h-4 w-4 text-indigo-600" />
            <h3 class="text-sm font-bold text-slate-900">業務拜訪與議價時間軸</h3>
          </div>
          <ol class="mt-4 space-y-4 border-l-2 border-indigo-100 pl-4">
            <li v-for="tl in activeCustomer.timeline" :key="tl.id" class="relative">
              <span class="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-indigo-500" />
              <div class="flex items-center gap-2 text-[11px] text-slate-500">
                <span class="font-mono font-semibold">{{ tl.date }}</span>
                <span>· {{ tl.author }}</span>
              </div>
              <p class="mt-1 text-xs leading-relaxed text-slate-700">{{ tl.summary }}</p>
            </li>
          </ol>
        </section>

        <!-- 競品破盤監控回報 -->
        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div class="flex items-center gap-2">
              <AlertOctagon class="h-4 w-4 text-rose-600" />
              <h3 class="text-sm font-bold text-slate-900">競品破盤情報監控</h3>
            </div>
            <button
              type="button"
              class="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
              @click="showCompForm = !showCompForm"
            >
              <PlusCircle class="h-3.5 w-3.5" />
              回報競品破盤
            </button>
          </div>

          <div v-if="showCompForm" class="mt-3 space-y-2 rounded-xl bg-rose-50 p-3 text-xs">
            <input v-model="compForm.competitorName" placeholder="競品品牌名稱" class="w-full rounded border border-rose-200 bg-white px-2.5 py-1.5" />
            <div class="grid grid-cols-2 gap-2">
              <input v-model.number="compForm.competitorPrice" type="number" placeholder="競品破盤價" class="rounded border border-rose-200 bg-white px-2.5 py-1.5" />
              <input v-model="compForm.channel" placeholder="發現通路" class="rounded border border-rose-200 bg-white px-2.5 py-1.5" />
            </div>
            <input v-model="compForm.note" placeholder="備註與建議因應對策" class="w-full rounded border border-rose-200 bg-white px-2.5 py-1.5" />
            <button type="button" class="rounded bg-rose-600 px-3 py-1.5 font-semibold text-white" @click="submitCompetitor">
              登錄情報
            </button>
          </div>

          <div class="mt-3 space-y-3">
            <div v-if="activeCustomer.competitorAlerts.length === 0" class="text-xs text-slate-400">
              目前無競品破盤回報紀錄
            </div>
            <div
              v-for="ca in activeCustomer.competitorAlerts"
              :key="ca.id"
              class="rounded-xl border border-rose-200 bg-rose-50/40 p-3.5 text-xs"
            >
              <div class="flex items-center justify-between font-bold text-rose-900">
                <span>{{ ca.competitorName }} · {{ ca.productName }}</span>
                <span class="font-mono text-rose-700">NT$ {{ ca.competitorPrice.toLocaleString() }}</span>
              </div>
              <div class="mt-1 text-[11px] text-slate-500">
                通路：{{ ca.channel }} ｜ 我方現行價 NT$ {{ ca.ourPrice.toLocaleString() }} ｜ 回報：{{ ca.reporter }} ({{ ca.date }})
              </div>
              <p class="mt-1.5 text-slate-700">{{ ca.note }}</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
