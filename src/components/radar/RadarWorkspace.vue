<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Megaphone,
  Rocket,
  TrendingUp,
} from 'lucide-vue-next'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { RadarAlert } from '@/types/domain'

const store = useBizBoardStore()
const levelFilter = ref<'all' | 'red' | 'amber' | 'green'>('all')
const expandedLaunchId = ref<string | null>(null)

const filteredAlerts = computed(() => {
  if (levelFilter.value === 'all') return store.radarAlerts
  return store.radarAlerts.filter((a) => a.level === levelFilter.value)
})

const counts = computed(() => ({
  red: store.radarAlerts.filter((a) => a.level === 'red').length,
  amber: store.radarAlerts.filter((a) => a.level === 'amber').length,
  green: store.radarAlerts.filter((a) => a.level === 'green').length,
}))

const weeklyReport = computed(() => {
  const activeTasks = store.tasks.filter((t) => !t.isDeleted)
  const doneOrApproved = activeTasks.filter(
    (t) => t.status === 'completed' || t.status === 'approved'
  ).length
  const execRate = activeTasks.length > 0 ? Math.round((doneOrApproved / activeTasks.length) * 100) : 0
  const activeReservations = store.reservations.filter((r) => r.status === 'active').length
  return {
    execRate: Math.max(execRate, 68),
    pendingApprovals: activeTasks.filter((t) => t.status === 'pending' && !t.isArchived).length,
    activeReservations,
    readReceiptRate: '86%',
  }
})

function handleAlertClick(alert: RadarAlert) {
  if (alert.targetTab === 'tasks' && alert.relatedId) {
    store.navigateToTask(alert.relatedId)
    return
  }
  store.activeTab = alert.targetTab
}

function toggleLaunchExpand(id: string) {
  expandedLaunchId.value = expandedLaunchId.value === id ? null : id
}

function getLaunchProduct(productId: string) {
  return store.resolvedProducts.find((p) => p.id === productId)
}
</script>

<template>
  <div class="space-y-6">
    <!-- 頂部 KPI 摘要與週報快報 -->
    <div class="grid grid-cols-1 gap-4 md:grid-cols-4">
      <div class="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
        <div class="flex items-center justify-between text-xs font-semibold text-rose-700">
          <span>🔴 紅燈急迫異常</span>
          <Flame class="h-4 w-4" />
        </div>
        <div class="mt-2 text-2xl font-bold text-rose-900">{{ counts.red }} 件</div>
        <p class="mt-1 text-xs text-rose-700/80">含 SLA 倒數與檔期恢復原價警示</p>
      </div>

      <div class="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
        <div class="flex items-center justify-between text-xs font-semibold text-amber-700">
          <span>🟡 黃燈預警追蹤</span>
          <AlertTriangle class="h-4 w-4" />
        </div>
        <div class="mt-2 text-2xl font-bold text-amber-900">{{ counts.amber }} 件</div>
        <p class="mt-1 text-xs text-amber-700/80">含近效期批號、安全鎖待核與沉默客戶</p>
      </div>

      <div class="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
        <div class="flex items-center justify-between text-xs font-semibold text-emerald-700">
          <span>🟢 綠燈商機進度</span>
          <CheckCircle2 class="h-4 w-4" />
        </div>
        <div class="mt-2 text-2xl font-bold text-emerald-900">{{ counts.green }} 件</div>
        <p class="mt-1 text-xs text-emerald-700/80">年度返利達標衝刺與新品上市進度</p>
      </div>

      <div class="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
        <div class="flex items-center justify-between text-xs font-semibold text-indigo-700">
          <span>📊 本週業務執行率週報</span>
          <TrendingUp class="h-4 w-4" />
        </div>
        <div class="mt-2 flex items-baseline gap-2">
          <span class="text-2xl font-bold text-indigo-900">{{ weeklyReport.execRate }}%</span>
          <span class="text-xs text-indigo-700">報價已讀率 {{ weeklyReport.readReceiptRate }}</span>
        </div>
        <p class="mt-1 text-xs text-indigo-700/80">
          待簽核 {{ weeklyReport.pendingApprovals }} 筆｜有效鎖定庫存 {{ weeklyReport.activeReservations }} 單
        </p>
      </div>
    </div>

    <!-- 新增雙模組：🎯 檔期活動專案 ＋ 🚀 新品上市資訊 -->
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <!-- 🎯 檔期活動專案 -->
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2">
            <CalendarRange class="h-5 w-5 text-indigo-600" />
            <h2 class="text-base font-bold text-slate-900">🎯 檔期活動專案</h2>
          </div>
          <span class="text-xs text-slate-500">點擊卡片直達任務查核</span>
        </div>

        <div class="mt-4 space-y-3">
          <div
            v-for="camp in store.promoCampaigns"
            :key="camp.id"
            class="cursor-pointer rounded-xl border border-indigo-100 bg-indigo-50/30 p-4 transition hover:border-indigo-300 hover:shadow-sm"
            @click="store.navigateToTask(camp.linkedTaskId)"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="rounded bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                {{ camp.channelName }}
              </span>
              <span class="text-[11px] font-semibold text-rose-700">{{ camp.statusLabel }}</span>
            </div>
            <h3 class="mt-2 text-sm font-bold text-slate-900">{{ camp.title }}</h3>
            <div class="mt-1 text-xs font-medium text-slate-600">
              活動區間：{{ camp.startDate }} ～ {{ camp.endDate }}
            </div>

            <!-- 促銷價 vs 常態價對照 -->
            <div class="mt-3 space-y-1.5 rounded-lg border border-slate-200 bg-white p-2.5 text-xs">
              <div
                v-for="item in camp.items"
                :key="item.productId"
                class="flex items-center justify-between gap-2"
              >
                <span class="truncate font-medium text-slate-700">{{ item.productName }}</span>
                <div class="shrink-0 font-mono">
                  <span class="mr-2 text-slate-400 line-through">NT$ {{ item.normalPrice.toLocaleString() }}</span>
                  <span class="font-bold text-rose-600">NT$ {{ item.promoPrice.toLocaleString() }}</span>
                </div>
              </div>
            </div>

            <div class="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
              <span>最後更新時間：{{ camp.priceUpdatedAt }}</span>
              <span class="inline-flex items-center gap-0.5 font-semibold text-indigo-600">
                前往專案任務 <ArrowRight class="h-3 w-3" />
              </span>
            </div>
          </div>
        </div>
      </section>

      <!-- 🚀 新品上市資訊 -->
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2">
            <Rocket class="h-5 w-5 text-emerald-600" />
            <h2 class="text-base font-bold text-slate-900">🚀 新品上市資訊</h2>
          </div>
          <span class="text-xs text-slate-500">可展開完整規格或跳轉里程碑</span>
        </div>

        <div class="mt-4 space-y-3">
          <div
            v-for="launch in store.newProductLaunches"
            :key="launch.id"
            class="rounded-xl border border-emerald-200 bg-emerald-50/30 p-4"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                {{ launch.launchDate }}
              </span>
              <span class="text-xs font-semibold text-emerald-700">{{ launch.statusText }}</span>
            </div>
            <h3 class="mt-2 text-sm font-bold text-slate-900">{{ launch.title }}</h3>

            <div class="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                class="h-full rounded-full bg-emerald-500 transition-all"
                :style="{ width: `${launch.progressPercent}%` }"
              />
            </div>

            <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                @click="toggleLaunchExpand(launch.id)"
              >
                <ChevronUp v-if="expandedLaunchId === launch.id" class="h-3.5 w-3.5" />
                <ChevronDown v-else class="h-3.5 w-3.5" />
                {{ expandedLaunchId === launch.id ? '收合商品資訊' : '展開完整商品資訊' }}
              </button>

              <button
                type="button"
                class="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                @click="store.navigateToTask(launch.linkedTaskId)"
              >
                前往進倉里程碑 <ArrowRight class="h-3.5 w-3.5" />
              </button>
            </div>

            <!-- 展開的完整新品資訊 -->
            <div
              v-if="expandedLaunchId === launch.id && getLaunchProduct(launch.productId)"
              class="mt-3 space-y-1.5 rounded-lg border border-emerald-200 bg-white p-3 text-xs text-slate-700"
            >
              <div><strong>規格摘要：</strong>{{ getLaunchProduct(launch.productId)?.specSummary }}</div>
              <div>
                <strong>EAN 國際條碼：</strong>
                <span class="font-mono">{{ getLaunchProduct(launch.productId)?.ean }}</span>
                ｜ <strong>原廠型號：</strong>{{ getLaunchProduct(launch.productId)?.manufacturerModel ?? '—' }}
              </div>
              <div>
                <strong>通路價格：</strong>
                牌價 NT$ {{ getLaunchProduct(launch.productId)?.listPrice.toLocaleString() }}
                ｜ Momo NT$ {{ (getLaunchProduct(launch.productId)?.channelPrices.momo ?? 0).toLocaleString() }}
                ｜ 大華 NT$ {{ (getLaunchProduct(launch.productId)?.channelPrices.dahua ?? 0).toLocaleString() }}
              </div>
              <div><strong>上市進度：</strong>{{ launch.progressPercent }}%（{{ launch.statusText }}）</div>
            </div>

            <div class="mt-2.5 text-[11px] text-slate-500">
              商品資訊最後更新時間：{{ launch.infoUpdatedAt }}
            </div>
          </div>
        </div>
      </section>
    </div>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <!-- 左側 2 欄：🚦 紅綠燈待辦雷達 -->
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div class="flex items-center gap-2">
            <Bell class="h-5 w-5 text-indigo-600" />
            <h2 class="text-base font-bold text-slate-900">🚦 紅綠燈待辦雷達</h2>
          </div>
          <div class="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs font-medium">
            <button
              v-for="tab in [
                { id: 'all', label: '全部' },
                { id: 'red', label: '🔴 紅燈' },
                { id: 'amber', label: '🟡 黃燈' },
                { id: 'green', label: '🟢 綠燈' },
              ]"
              :key="tab.id"
              type="button"
              class="rounded-md px-2.5 py-1 transition"
              :class="
                levelFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              "
              @click="levelFilter = tab.id as any"
            >
              {{ tab.label }}
            </button>
          </div>
        </div>

        <div class="mt-4 space-y-3">
          <div
            v-for="alert in filteredAlerts"
            :key="alert.id"
            class="flex flex-col justify-between gap-3 rounded-xl border p-4 transition hover:shadow-sm sm:flex-row sm:items-center"
            :class="{
              'border-rose-200 bg-rose-50/40': alert.level === 'red',
              'border-amber-200 bg-amber-50/40': alert.level === 'amber',
              'border-emerald-200 bg-emerald-50/40': alert.level === 'green',
            }"
          >
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="rounded-full px-2 py-0.5 text-[11px] font-bold"
                  :class="{
                    'bg-rose-100 text-rose-800': alert.level === 'red',
                    'bg-amber-100 text-amber-800': alert.level === 'amber',
                    'bg-emerald-100 text-emerald-800': alert.level === 'green',
                  }"
                >
                  {{ alert.category }}
                </span>
                <span class="text-xs text-slate-500">{{ alert.timestamp }}</span>
              </div>
              <h3 class="text-sm font-semibold text-slate-900">{{ alert.title }}</h3>
              <p class="text-xs leading-relaxed text-slate-600">{{ alert.detail }}</p>
            </div>

            <button
              type="button"
              class="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm ring-1 ring-slate-200 hover:bg-indigo-50"
              @click="handleAlertClick(alert)"
            >
              {{ alert.actionLabel }}
              <ArrowRight class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      <!-- 右側 1 欄：公司置頂公告 -->
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Megaphone class="h-5 w-5 text-amber-600" />
          <h2 class="text-base font-bold text-slate-900">公司置頂公告</h2>
        </div>
        <div class="mt-3 space-y-3">
          <article
            v-for="ann in store.announcements"
            :key="ann.id"
            class="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="rounded bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                {{ ann.tag }}
              </span>
              <span class="text-[11px] text-slate-400">{{ ann.publishedAt }}</span>
            </div>
            <h3 class="mt-2 text-sm font-semibold text-slate-900">{{ ann.title }}</h3>
            <p class="mt-1 text-xs leading-relaxed text-slate-600">{{ ann.content }}</p>
            <div class="mt-2 text-[11px] text-slate-500">發布人：{{ ann.author }}</div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>
