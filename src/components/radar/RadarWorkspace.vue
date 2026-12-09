<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowRight,
  Bell,
  CalendarRange,
  ChevronDown,
  ChevronUp,
  Megaphone,
  Rocket,
} from 'lucide-vue-next'
import {
  getRadarLevelLabel,
  sortRadarAlertsByPriority,
  summarizeRadarAlerts,
} from '@/core/radarEngine'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { RadarAlert } from '@/types/domain'

const store = useBizBoardStore()

// 預設僅展開「公司置頂公告」，其餘區塊預設皆為收合狀態
const isAnnouncementOpen = ref(true)
const isRadarOpen = ref(false)
const isPromoOpen = ref(false)
const isNewProductOpen = ref(false)

const expandedLaunchId = ref<string | null>(null)

const sortedAlerts = computed(() => sortRadarAlertsByPriority(store.radarAlerts))
const alertSummary = computed(() => summarizeRadarAlerts(store.radarAlerts))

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
  <div class="space-y-4">
    <!-- 1. 公司置頂公告（預設展開） -->
    <section
      class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/80 dark:bg-[#131B2E]"
    >
      <button
        type="button"
        class="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50/80 dark:hover:bg-[#1E293B]"
        @click="isAnnouncementOpen = !isAnnouncementOpen"
      >
        <div class="flex items-center gap-2.5">
          <Megaphone class="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <h2 class="text-base font-bold text-slate-900 dark:text-slate-50">公司置頂公告</h2>
        </div>

        <div class="flex items-center gap-2.5">
          <span
            class="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200"
          >
            {{ store.announcements.length }} 則公告
          </span>
          <ChevronUp
            v-if="isAnnouncementOpen"
            class="h-4 w-4 text-slate-500 dark:text-slate-300"
          />
          <ChevronDown v-else class="h-4 w-4 text-slate-500 dark:text-slate-300" />
        </div>
      </button>

      <div
        v-if="isAnnouncementOpen"
        class="space-y-3 border-t border-slate-100 p-5 dark:border-slate-700/80"
      >
        <article
          v-for="ann in store.announcements"
          :key="ann.id"
          class="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-600 dark:bg-[#1E293B]"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span
              class="rounded bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800 dark:bg-indigo-500/25 dark:text-indigo-200"
            >
              {{ ann.tag }}
            </span>
            <span class="text-[11px] text-slate-500 dark:text-slate-300">{{ ann.publishedAt }}</span>
          </div>
          <h3 class="mt-2 text-sm font-bold text-slate-900 dark:text-slate-50">{{ ann.title }}</h3>
          <p class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{{ ann.content }}</p>
          <div class="mt-2 text-[11px] text-slate-500 dark:text-slate-300">發布人：{{ ann.author }}</div>
        </article>
      </div>
    </section>

    <!-- 2. 待辦雷達（預設收合；整合紅/黃/綠燈並顯示待處理總件數） -->
    <section
      class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/80 dark:bg-[#131B2E]"
    >
      <button
        type="button"
        class="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50/80 dark:hover:bg-[#1E293B]"
        @click="isRadarOpen = !isRadarOpen"
      >
        <div class="flex items-center gap-2.5">
          <Bell class="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <h2 class="text-base font-bold text-slate-900 dark:text-slate-50">待辦雷達</h2>
        </div>

        <div class="flex items-center gap-2.5">
          <span
            class="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800 dark:bg-rose-500/25 dark:text-rose-200"
          >
            待處理 {{ alertSummary.total }} 件
          </span>
          <ChevronUp v-if="isRadarOpen" class="h-4 w-4 text-slate-500 dark:text-slate-300" />
          <ChevronDown v-else class="h-4 w-4 text-slate-500 dark:text-slate-300" />
        </div>
      </button>

      <div
        v-if="isRadarOpen"
        class="space-y-3 border-t border-slate-100 p-5 dark:border-slate-700/80"
      >
        <div
          v-for="alert in sortedAlerts"
          :key="alert.id"
          class="flex flex-col justify-between gap-3 rounded-xl border p-4 transition hover:shadow-sm sm:flex-row sm:items-center"
          :class="{
            'border-rose-200 bg-rose-50/40 dark:border-rose-500/50 dark:bg-rose-950/35':
              alert.level === 'red',
            'border-amber-200 bg-amber-50/40 dark:border-amber-500/50 dark:bg-amber-950/35':
              alert.level === 'amber',
            'border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/50 dark:bg-emerald-950/35':
              alert.level === 'green',
          }"
        >
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
                :class="{
                  'bg-rose-600 text-white': alert.level === 'red',
                  'bg-amber-500 text-slate-950': alert.level === 'amber',
                  'bg-emerald-600 text-white': alert.level === 'green',
                }"
              >
                {{ getRadarLevelLabel(alert.level) }}
              </span>
              <span
                class="rounded-full px-2 py-0.5 text-[11px] font-bold"
                :class="{
                  'bg-rose-100 text-rose-800 dark:bg-rose-500/25 dark:text-rose-200':
                    alert.level === 'red',
                  'bg-amber-100 text-amber-800 dark:bg-amber-500/25 dark:text-amber-200':
                    alert.level === 'amber',
                  'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200':
                    alert.level === 'green',
                }"
              >
                {{ alert.category }}
              </span>
              <span class="text-xs text-slate-500 dark:text-slate-300">{{ alert.timestamp }}</span>
            </div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-slate-50">{{ alert.title }}</h3>
            <p class="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{{ alert.detail }}</p>
          </div>

          <button
            type="button"
            class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 dark:border-slate-600 dark:bg-[#1E293B] dark:text-indigo-200 dark:hover:bg-slate-700"
            @click="handleAlertClick(alert)"
          >
            {{ alert.actionLabel }}
            <ArrowRight class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>

    <!-- 3. 檔期活動專案（預設收合） -->
    <section
      class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/80 dark:bg-[#131B2E]"
    >
      <button
        type="button"
        class="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50/80 dark:hover:bg-[#1E293B]"
        @click="isPromoOpen = !isPromoOpen"
      >
        <div class="flex items-center gap-2.5">
          <CalendarRange class="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <h2 class="text-base font-bold text-slate-900 dark:text-slate-50">檔期活動專案</h2>
        </div>

        <div class="flex items-center gap-2.5">
          <span
            class="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800 dark:bg-indigo-500/25 dark:text-indigo-200"
          >
            {{ store.promoCampaigns.length }} 檔進行中
          </span>
          <ChevronUp v-if="isPromoOpen" class="h-4 w-4 text-slate-500 dark:text-slate-300" />
          <ChevronDown v-else class="h-4 w-4 text-slate-500 dark:text-slate-300" />
        </div>
      </button>

      <div
        v-if="isPromoOpen"
        class="grid grid-cols-1 gap-4 border-t border-slate-100 p-5 dark:border-slate-700/80 lg:grid-cols-2"
      >
        <div
          v-for="camp in store.promoCampaigns"
          :key="camp.id"
          class="cursor-pointer rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 transition hover:border-indigo-400 hover:shadow-sm dark:border-slate-600 dark:bg-[#1E293B]"
          @click="store.navigateToTask(camp.linkedTaskId)"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span
              class="rounded bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-500/25 dark:text-indigo-200"
            >
              {{ camp.channelName }}
            </span>
            <span class="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
              {{ camp.statusLabel }}
            </span>
          </div>
          <h3 class="mt-2 text-sm font-bold text-slate-900 dark:text-slate-50">{{ camp.title }}</h3>
          <div class="mt-1 text-xs font-medium text-slate-600 dark:text-slate-300">
            活動區間：{{ camp.startDate }} ～ {{ camp.endDate }}
          </div>

          <!-- 促銷價 vs 常態價對照 -->
          <div
            class="mt-3 space-y-1.5 rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-600 dark:bg-[#131B2E]"
          >
            <div
              v-for="item in camp.items"
              :key="item.productId"
              class="flex items-center justify-between gap-2"
            >
              <span class="truncate font-medium text-slate-700 dark:text-slate-200">
                {{ item.productName }}
              </span>
              <div class="shrink-0 font-mono">
                <span class="mr-2 text-slate-400 line-through">
                  NT$ {{ item.normalPrice.toLocaleString() }}
                </span>
                <span class="font-bold text-rose-600 dark:text-rose-300">
                  NT$ {{ item.promoPrice.toLocaleString() }}
                </span>
              </div>
            </div>
          </div>

          <div class="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-300">
            <span>最後更新時間：{{ camp.priceUpdatedAt }}</span>
            <span class="inline-flex items-center gap-0.5 font-semibold text-indigo-600 dark:text-indigo-300">
              前往專案任務 <ArrowRight class="h-3 w-3" />
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. 新品（預設收合；僅顯示標準牌價，移除各通路專屬價格） -->
    <section
      class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/80 dark:bg-[#131B2E]"
    >
      <button
        type="button"
        class="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50/80 dark:hover:bg-[#1E293B]"
        @click="isNewProductOpen = !isNewProductOpen"
      >
        <div class="flex items-center gap-2.5">
          <Rocket class="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <h2 class="text-base font-bold text-slate-900 dark:text-slate-50">新品</h2>
        </div>

        <div class="flex items-center gap-2.5">
          <span
            class="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200"
          >
            {{ store.newProductLaunches.length }} 項新品
          </span>
          <ChevronUp
            v-if="isNewProductOpen"
            class="h-4 w-4 text-slate-500 dark:text-slate-300"
          />
          <ChevronDown v-else class="h-4 w-4 text-slate-500 dark:text-slate-300" />
        </div>
      </button>

      <div
        v-if="isNewProductOpen"
        class="grid grid-cols-1 gap-4 border-t border-slate-100 p-5 dark:border-slate-700/80 lg:grid-cols-2"
      >
        <div
          v-for="launch in store.newProductLaunches"
          :key="launch.id"
          class="rounded-xl border border-emerald-200 bg-emerald-50/30 p-4 dark:border-slate-600 dark:bg-[#1E293B]"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span
              class="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/25 dark:text-emerald-200"
            >
              {{ launch.launchDate }}
            </span>
            <span class="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {{ launch.statusText }}
            </span>
          </div>

          <div class="mt-2 flex flex-wrap items-baseline justify-between gap-2">
            <h3 class="text-sm font-bold text-slate-900 dark:text-slate-50">{{ launch.title }}</h3>
            <span
              v-if="getLaunchProduct(launch.productId)"
              class="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300"
            >
              標準牌價 NT$ {{ getLaunchProduct(launch.productId)?.listPrice.toLocaleString() }}
            </span>
          </div>

          <div class="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              class="h-full rounded-full bg-emerald-500 transition-all"
              :style="{ width: `${launch.progressPercent}%` }"
            />
          </div>

          <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-[#131B2E] dark:text-slate-200 dark:hover:bg-slate-700"
              @click="toggleLaunchExpand(launch.id)"
            >
              <ChevronUp v-if="expandedLaunchId === launch.id" class="h-3.5 w-3.5" />
              <ChevronDown v-else class="h-3.5 w-3.5" />
              {{ expandedLaunchId === launch.id ? '收合商品資訊' : '展開商品資訊' }}
            </button>

            <button
              type="button"
              class="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-300"
              @click="store.navigateToTask(launch.linkedTaskId)"
            >
              前往進倉里程碑 <ArrowRight class="h-3.5 w-3.5" />
            </button>
          </div>

          <!-- 展開的新品詳情（僅顯示標準牌價，不含各通路專屬價格） -->
          <div
            v-if="expandedLaunchId === launch.id && getLaunchProduct(launch.productId)"
            class="mt-3 space-y-1.5 rounded-lg border border-emerald-200 bg-white p-3 text-xs text-slate-700 dark:border-slate-600 dark:bg-[#131B2E] dark:text-slate-200"
          >
            <div><strong>規格摘要：</strong>{{ getLaunchProduct(launch.productId)?.specSummary }}</div>
            <div>
              <strong>EAN 國際條碼：</strong>
              <span class="font-mono">{{ getLaunchProduct(launch.productId)?.ean }}</span>
              ｜ <strong>原廠型號：</strong>{{ getLaunchProduct(launch.productId)?.manufacturerModel ?? '—' }}
            </div>
            <div>
              <strong>標準牌價（建議售價）：</strong>
              <span class="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                NT$ {{ getLaunchProduct(launch.productId)?.listPrice.toLocaleString() }}
              </span>
            </div>
            <div><strong>上市進度：</strong>{{ launch.progressPercent }}%（{{ launch.statusText }}）</div>
          </div>

          <div class="mt-2.5 text-[11px] text-slate-500 dark:text-slate-300">
            商品資訊最後更新時間：{{ launch.infoUpdatedAt }}
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
