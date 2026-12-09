<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronUp, Handshake, Plus } from 'lucide-vue-next'
import AddChannelModal from '@/components/common/AddChannelModal.vue'
import ChannelInfoPopover from '@/components/crm/ChannelInfoPopover.vue'
import CustomerDetailPanel from '@/components/crm/CustomerDetailPanel.vue'
import { SALES_STAFF_LIST } from '@/config/roles'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const store = useBizBoardStore()
const ownerFilter = ref<string>('all')
const selectedCustId = ref<string>(store.accessibleCustomers[0]?.id ?? '')
const mobileExpandedCustId = ref<string | null>(null)
const showAddChannelModal = ref(false)

// 主管 / 管理層支援依負責業務篩選；一般業務僅顯示自己負責管轄的通路
const displayedCustomers = computed(() => {
  const base = store.accessibleCustomers
  if (!store.hasAllChannelsAccess || ownerFilter.value === 'all') {
    return base
  }
  return base.filter((c) => c.ownerId === ownerFilter.value)
})

const totalRevenueSummary = computed(() =>
  displayedCustomers.value.reduce((sum, c) => sum + c.currentRevenueTwd, 0)
)

const activeCustomer = computed(
  () =>
    displayedCustomers.value.find((c) => c.id === selectedCustId.value) ??
    displayedCustomers.value[0]
)

// 切換角色時重置篩選與選中狀態
watch(
  () => store.activeRole,
  () => {
    ownerFilter.value = 'all'
    mobileExpandedCustId.value = null
    selectedCustId.value = store.accessibleCustomers[0]?.id ?? ''
  }
)

function selectCustomer(id: string) {
  selectedCustId.value = id
  mobileExpandedCustId.value = id
}

function collapseMobileCustomer() {
  mobileExpandedCustId.value = null
}

function handleChannelCreated(id: string) {
  selectedCustId.value = id
  mobileExpandedCustId.value = id
}
</script>

<template>
  <div class="space-y-4">
    <!-- 頂部權限統計摘要條 -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <Handshake class="h-4 w-4 text-indigo-600" />
        <span class="font-bold text-slate-900">
          {{ store.hasAllChannelsAccess ? '全公司合作通路 / 客戶總覽' : `${store.currentUser.name} 管轄之合作通路 / 客戶` }}
        </span>
        <span class="rounded-full bg-indigo-50 px-2.5 py-0.5 font-semibold text-indigo-700">
          共 {{ displayedCustomers.length }} 家通路
        </span>
        <span class="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono font-semibold text-emerald-700">
          累計業績 NT$ {{ (totalRevenueSummary / 10000).toFixed(0) }} 萬
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <!-- 主管 / 管理層限定：依負責業務篩選 -->
        <select
          v-if="store.hasAllChannelsAccess"
          v-model="ownerFilter"
          class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
        >
          <option value="all">全部負責業務</option>
          <option v-for="s in SALES_STAFF_LIST" :key="s.id" :value="s.id">
            僅看：{{ s.name }}
          </option>
        </select>

        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          @click="showAddChannelModal = true"
        >
          <Plus class="h-3.5 w-3.5" />
          新增通路
        </button>
      </div>
    </div>

    <!-- 主內容區：桌面雙欄 / 手機卡片內嵌展開（對齊任務工作台樣式） -->
    <div class="grid grid-cols-1 gap-6 md:grid-cols-4 md:items-start">
      <!-- 左側客戶清單 -->
      <aside class="space-y-2.5 md:col-span-1">
        <div
          v-if="displayedCustomers.length === 0"
          class="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500"
        >
          目前無符合條件的合作通路或客戶
        </div>

        <div v-for="c in displayedCustomers" :key="c.id">
          <!-- 手機版 (< 768px) 展開中：置頂單行標題列（含驚嘆號通路屬性提示） + 下方詳情（不重複通路標題） -->
          <div
            v-if="mobileExpandedCustId === c.id"
            class="overflow-visible rounded-2xl border-2 border-indigo-400 bg-indigo-50/90 shadow-md dark:border-indigo-500 dark:bg-indigo-950/60 md:hidden"
          >
            <div
              role="button"
              tabindex="0"
              class="sticky top-0 z-20 flex w-full cursor-pointer items-center justify-between gap-2 rounded-t-2xl border-b border-indigo-300/80 bg-indigo-100 px-4 py-3 text-left transition hover:bg-indigo-200/70 dark:border-indigo-700 dark:bg-indigo-950"
              @click="collapseMobileCustomer"
              @keydown.enter.prevent="collapseMobileCustomer"
              @keydown.space.prevent="collapseMobileCustomer"
            >
              <div class="flex min-w-0 flex-1 items-center gap-2">
                <span class="truncate text-sm font-bold text-indigo-950 dark:text-indigo-100">
                  {{ c.name }}
                </span>
                <ChannelInfoPopover :customer="c" />
                <span class="shrink-0 rounded bg-indigo-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200">
                  {{ Math.round((c.currentRevenueTwd / c.annualTargetTwd) * 100) }}%
                </span>
              </div>
              <span class="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                收合
                <ChevronUp class="h-4 w-4" />
              </span>
            </div>

            <CustomerDetailPanel :customer="c" embedded />
          </div>

          <!-- 原始客戶卡片（桌面版恆顯示；手機版未展開時顯示） -->
          <button
            type="button"
            class="w-full rounded-2xl border p-4 text-left transition"
            :class="[
              mobileExpandedCustId === c.id ? 'hidden md:block' : 'block',
              activeCustomer?.id === c.id
                ? 'border-2 border-indigo-400 bg-indigo-50/90 shadow-md dark:border-indigo-500 dark:bg-indigo-950/60'
                : 'border-slate-200 bg-white hover:bg-slate-50',
            ]"
            @click="selectCustomer(c.id)"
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
            <div class="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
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
        </div>
      </aside>

      <!-- 右側客戶詳情（僅電腦/大螢幕 >= 768px 顯示） -->
      <div v-if="activeCustomer" class="hidden md:col-span-3 md:block">
        <CustomerDetailPanel :customer="activeCustomer" />
      </div>
    </div>

    <AddChannelModal
      v-if="showAddChannelModal"
      @close="showAddChannelModal = false"
      @created="handleChannelCreated"
    />
  </div>
</template>
