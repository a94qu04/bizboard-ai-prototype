<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AlertOctagon,
  Clock,
  Handshake,
  Plus,
  PlusCircle,
  Rocket,
  Send,
  ShoppingCart,
} from 'lucide-vue-next'
import AddChannelModal from '@/components/common/AddChannelModal.vue'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const store = useBizBoardStore()
const selectedCustId = ref<string>(store.customers[0]?.id ?? '')
const showAddChannelModal = ref(false)
const showSelfOrderPreview = ref(false)
const showCompForm = ref(false)
const showTimelineForm = ref(false)

const timelineForm = ref({
  type: 'visit' as 'visit' | 'negotiation' | 'contract' | 'promo',
  summary: '',
  addRevenueTwd: 0,
})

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

const milestoneProgress = computed(() => {
  const list = activeCustomer.value?.newProductMilestones ?? []
  if (list.length === 0) return { done: 0, total: 0, pct: 0 }
  const done = list.filter((m) => m.done).length
  return { done, total: list.length, pct: Math.round((done / list.length) * 100) }
})

function submitTimeline() {
  if (!activeCustomer.value || !timelineForm.value.summary.trim()) return
  store.addCustomerTimelineEntry(activeCustomer.value.id, {
    type: timelineForm.value.type,
    summary: timelineForm.value.summary.trim(),
    addRevenueTwd: timelineForm.value.addRevenueTwd,
  })
  timelineForm.value.summary = ''
  timelineForm.value.addRevenueTwd = 0
  showTimelineForm.value = false
}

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
    <!-- 左側客戶清單 + 新增合作通路按鈕 -->
    <aside class="space-y-2.5 lg:col-span-1">
      <div class="flex items-center justify-between px-1">
        <div class="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <Handshake class="h-4 w-4 text-indigo-600" />
          合作通路 / 客戶
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700"
          @click="showAddChannelModal = true"
        >
          <Plus class="h-3.5 w-3.5" />
          新增通路
        </button>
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
          <span>扣點 {{ c.defaultRebatePercent }}%+{{ c.defaultBackendFeePercent }}%</span>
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
            <p class="mt-0.5 text-[11px] text-slate-500">
              預設回饋 {{ activeCustomer.defaultRebatePercent }}% · 後扣 {{ activeCustomer.defaultBackendFeePercent }}% · 退貨率 {{ activeCustomer.defaultReturnRatePercent }}% · 圖片規格 {{ activeCustomer.imageSpec.width }}×{{ activeCustomer.imageSpec.height }} {{ activeCustomer.imageSpec.format }}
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
        </div>

        <!-- 客戶端免下載自助補貨微表單預覽 -->
        <div
          v-if="showSelfOrderPreview"
          class="mt-4 rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/40 p-4"
        >
          <div class="text-xs font-bold text-indigo-900">
            📱 客戶端免登入自助補貨微表單預覽（{{ activeCustomer.name }}）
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
                  貴司合約價：NT$ {{ (p.channelPrices[activeCustomer.channelKey] ?? p.listPrice).toLocaleString() }} / {{ p.unit }}
                </div>
              </div>
              <input
                v-model.number="selfOrderQty[p.id]"
                type="number"
                min="0"
                class="w-16 rounded border border-slate-300 px-2 py-1 text-right font-mono"
              />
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

      <!-- 業務可直接更新：新品上架 5 階段進度里程碑 -->
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2">
            <Rocket class="h-4 w-4 text-emerald-600" />
            <h3 class="text-sm font-bold text-slate-900">
              新品上架 5 階段進度里程碑（完成 {{ milestoneProgress.done }}/{{ milestoneProgress.total }}）
            </h3>
          </div>
          <span
            class="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            :class="
              store.currentPermission.canUpdateCrmProgress
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-slate-100 text-slate-500'
            "
          >
            {{
              store.currentPermission.canUpdateCrmProgress
                ? '✅ 當前角色可直接勾選更新並儲存'
                : '唯讀模式（業務 / 主管以上可更新）'
            }}
          </span>
        </div>

        <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-5">
          <button
            v-for="(m, idx) in activeCustomer.newProductMilestones"
            :key="m.stage"
            type="button"
            class="rounded-xl border p-3 text-left text-xs transition"
            :class="
              m.done
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-white'
            "
            @click="store.toggleCustomerMilestone(activeCustomer.id, idx)"
          >
            <div class="font-bold">{{ m.done ? '✅ 已完成' : '⏳ 進行中' }}</div>
            <div class="mt-1 leading-snug">{{ m.stage }}</div>
          </button>
        </div>
      </section>

      <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
        <!-- 議價與拜訪時間軸（業務可直接新增紀錄與合約進度） -->
        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <div class="flex items-center gap-2">
              <Clock class="h-4 w-4 text-indigo-600" />
              <h3 class="text-sm font-bold text-slate-900">業務拜訪與合約進度時間軸</h3>
            </div>
            <button
              v-if="store.currentPermission.canUpdateCrmProgress"
              type="button"
              class="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
              @click="showTimelineForm = !showTimelineForm"
            >
              <PlusCircle class="h-3.5 w-3.5" />
              新增拜訪 / 進度
            </button>
          </div>

          <div v-if="showTimelineForm" class="mt-3 space-y-2 rounded-xl bg-indigo-50/70 p-3 text-xs">
            <div class="grid grid-cols-2 gap-2">
              <select v-model="timelineForm.type" class="rounded border border-indigo-200 bg-white px-2 py-1.5">
                <option value="visit">門市 / 客戶拜訪</option>
                <option value="negotiation">價格協商議價</option>
                <option value="contract">合約 / 業績推進</option>
                <option value="promo">檔期活動回報</option>
              </select>
              <input
                v-model.number="timelineForm.addRevenueTwd"
                type="number"
                min="0"
                step="10000"
                placeholder="新增成交業績 (NT$ 選填)"
                class="rounded border border-indigo-200 bg-white px-2 py-1.5"
              />
            </div>
            <textarea
              v-model="timelineForm.summary"
              rows="2"
              placeholder="輸入拜訪摘要、議價結論或合約推進事項..."
              class="w-full rounded border border-indigo-200 bg-white px-2.5 py-1.5"
            />
            <button type="button" class="rounded bg-indigo-600 px-3 py-1.5 font-semibold text-white" @click="submitTimeline">
              儲存拜訪紀錄
            </button>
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

    <AddChannelModal
      v-if="showAddChannelModal"
      @close="showAddChannelModal = false"
      @created="(id) => (selectedCustId = id)"
    />
  </div>
</template>
