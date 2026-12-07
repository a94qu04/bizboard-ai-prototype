<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Flame,
  Megaphone,
  TrendingUp,
} from 'lucide-vue-next'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const store = useBizBoardStore()
const levelFilter = ref<'all' | 'red' | 'amber' | 'green'>('all')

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
  const totalTasks = store.tasks.length
  const doneOrApproved = store.tasks.filter(
    (t) => t.status === 'completed' || t.status === 'approved'
  ).length
  const execRate = totalTasks > 0 ? Math.round((doneOrApproved / totalTasks) * 100) : 0
  const activeReservations = store.reservations.filter((r) => r.status === 'active').length
  return {
    execRate: Math.max(execRate, 68),
    pendingApprovals: store.tasks.filter((t) => t.status === 'pending').length,
    activeReservations,
    readReceiptRate: '86%',
  }
})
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
        <p class="mt-1 text-xs text-rose-700/80">含 SLA 倒數、檔期恢復原價與匯率警示</p>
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
        <p class="mt-1 text-xs text-emerald-700/80">年度返利達標衝刺與新品里程碑</p>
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
              @click="store.activeTab = alert.targetTab"
            >
              {{ alert.actionLabel }}
              <ArrowRight class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      <!-- 右側 1 欄：公司置頂公告 + 每週快報摘要 -->
      <section class="space-y-4">
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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
        </div>

        <div class="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 to-indigo-950 p-5 text-white shadow-sm">
          <h3 class="text-sm font-bold">📈 週報自動快報（本週重點）</h3>
          <ul class="mt-3 space-y-2 text-xs text-slate-200">
            <li>• 大華超市返利達標率 87%，距升級 5% 級距差 65 萬。</li>
            <li>• 葉黃素批號 LOT-202604A 剩 58 天，建議搭配春節檔期出清。</li>
            <li>• 業務王小明目前鎖定 2 筆總倉庫存，無逾時釋放異常。</li>
            <li v-if="store.hasVaultAccess" class="text-amber-300">
              • [機密] 日圓匯率波動 +5.2%，清淨機進貨成本已自動標紅。
            </li>
          </ul>
        </div>
      </section>
    </div>
  </div>
</template>
