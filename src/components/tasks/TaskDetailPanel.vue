<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Lock,
  PackageCheck,
  Save,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-vue-next'
import { calculateNetRevenueFromPrice } from '@/core/pricingEngine'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { TaskItem } from '@/types/domain'

const props = defineProps<{
  task: TaskItem
  isEditing: boolean
  groupSurface?: boolean
  embedded?: boolean
}>()

const emit = defineEmits<{
  doneEdit: []
}>()

const store = useBizBoardStore()
const reviewNote = ref('')
const adjustedApprovedPrice = ref<number>(props.task.proposedPrice ?? 0)

// 編輯表單狀態
const editTitle = ref(props.task.title)
const editDesc = ref(props.task.description)
const editDueAt = ref(props.task.dueAt)
const editProposedPrice = ref<number>(props.task.proposedPrice ?? 0)

watch(
  () => props.task,
  (t) => {
    adjustedApprovedPrice.value = t.proposedPrice ?? 0
    editTitle.value = t.title
    editDesc.value = t.description
    editDueAt.value = t.dueAt
    editProposedPrice.value = t.proposedPrice ?? 0
    reviewNote.value = ''
  },
  { immediate: true }
)

const linkedProduct = computed(() =>
  props.task.productId
    ? store.resolvedProducts.find((p) => p.id === props.task.productId)
    : undefined
)

const totalDeductionPercent = computed(() => {
  const r = props.task.rebatePercent ?? 10
  const b = props.task.backendFeePercent ?? 5
  const ret = props.task.returnRatePercent ?? 2
  return r + b + ret
})

// 系統底線價（供紅燈防呆警告，非特權角色不揭露真實數字）
const systemFloorPrice = computed(() =>
  props.task.productId
    ? store._systemVaultForRuleGuard[props.task.productId]?.floorPriceTwd
    : undefined
)

const proposedSim = computed(() =>
  calculateNetRevenueFromPrice(
    props.task.proposedPrice ?? 0,
    totalDeductionPercent.value,
    linkedProduct.value?.vault?.baseCostTwd,
    systemFloorPrice.value
  )
)

const adjustedSim = computed(() =>
  calculateNetRevenueFromPrice(
    adjustedApprovedPrice.value,
    totalDeductionPercent.value,
    linkedProduct.value?.vault?.baseCostTwd,
    systemFloorPrice.value
  )
)

function statusBadge(status: TaskItem['status']) {
  const map: Record<TaskItem['status'], { label: string; cls: string }> = {
    pending: { label: '待主管簽核', cls: 'bg-rose-100 text-rose-800' },
    in_progress: { label: '執行追蹤中', cls: 'bg-amber-100 text-amber-800' },
    approved: { label: '已核准同步', cls: 'bg-emerald-100 text-emerald-800' },
    rejected: { label: '已退回', cls: 'bg-slate-200 text-slate-700' },
    completed: { label: '已結案', cls: 'bg-indigo-100 text-indigo-800' },
  }
  return map[status]
}

function handleSaveEdit() {
  store.editTask(props.task.id, {
    title: editTitle.value.trim() || props.task.title,
    description: editDesc.value.trim(),
    dueAt: editDueAt.value.trim() || props.task.dueAt,
    proposedPrice: props.task.type === 'price_approval' ? editProposedPrice.value : undefined,
  })
  emit('doneEdit')
}

function handleReview(decision: 'approved' | 'rejected') {
  store.reviewTask(
    props.task.id,
    decision,
    reviewNote.value,
    decision === 'approved' ? adjustedApprovedPrice.value : undefined
  )
  reviewNote.value = ''
}
</script>

<template>
  <div
    :class="
      props.embedded
        ? 'p-4'
        : props.groupSurface
        ? 'rounded-2xl border-2 border-indigo-400 bg-indigo-50/90 p-5 shadow-md dark:border-indigo-500 dark:bg-indigo-950/60'
        : 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'
    "
  >
    <!-- 編輯模式表單 -->
    <div v-if="props.isEditing" class="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 text-xs">
      <div class="font-bold text-indigo-950">✏️ 編輯任務卡片</div>
      <div>
        <label class="font-semibold text-slate-600">任務標題</label>
        <input v-model="editTitle" type="text" class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5" />
      </div>
      <div>
        <label class="font-semibold text-slate-600">任務說明</label>
        <textarea v-model="editDesc" rows="2" class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5" />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="font-semibold text-slate-600">期限</label>
          <input v-model="editDueAt" type="text" class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5" />
        </div>
        <div v-if="props.task.type === 'price_approval'">
          <label class="font-semibold text-slate-600">申請售價 (NT$)</label>
          <input v-model.number="editProposedPrice" type="number" class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono" />
        </div>
      </div>
      <div class="flex justify-end gap-2">
        <button type="button" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700" @click="emit('doneEdit')">
          取消
        </button>
        <button type="button" class="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700" @click="handleSaveEdit">
          <Save class="h-3.5 w-3.5" />
          儲存變更
        </button>
      </div>
    </div>

    <!-- 一般檢視模式 -->
    <template v-else>
      <div class="border-b border-slate-100 pb-3.5">
        <div class="flex flex-wrap items-center gap-2">
          <span class="rounded-full px-2.5 py-0.5 text-xs font-bold" :class="statusBadge(props.task.status).cls">
            {{ statusBadge(props.task.status).label }}
          </span>
          <span v-if="props.task.channelName" class="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
            通路：{{ props.task.channelName }}
          </span>
        </div>
        <h3 class="mt-2 text-base font-bold text-slate-900">{{ props.task.title }}</h3>
        <p class="mt-1 text-xs text-slate-600">{{ props.task.description }}</p>
      </div>

      <!-- 價格簽核強化面板：進貨成本（ACL控管）、申請售價、預估實收與核准售價調整試算 -->
      <div v-if="props.task.type === 'price_approval'" class="mt-4 space-y-4">
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <!-- 進貨成本 (ACL) -->
          <div
            class="rounded-xl border p-3 text-center"
            :class="store.hasVaultAccess ? 'border-amber-200 bg-amber-50/70' : 'border-slate-200 bg-slate-50'"
          >
            <div class="text-[11px] font-semibold text-slate-500">進貨成本（ACL 權限控管）</div>
            <template v-if="store.hasVaultAccess && linkedProduct?.vault">
              <div class="mt-1 font-mono text-lg font-extrabold text-amber-950">
                NT$ {{ linkedProduct.vault.baseCostTwd.toLocaleString() }}
              </div>
              <div class="text-[10px] text-amber-800">
                毛利底線價：NT$ {{ linkedProduct.vault.floorPriceTwd.toLocaleString() }}
              </div>
            </template>
            <template v-else>
              <div class="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-slate-500">
                <Lock class="h-3.5 w-3.5" />
                機密區已隔離
              </div>
              <div class="text-[10px] text-slate-400">僅 GM / PM / 採購可見</div>
            </template>
          </div>

          <!-- 申請售價 -->
          <div class="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 text-center">
            <div class="text-[11px] font-semibold text-indigo-700">申請售價（含稅）</div>
            <div class="mt-1 font-mono text-lg font-extrabold text-indigo-900">
              NT$ {{ (props.task.proposedPrice ?? 0).toLocaleString() }}
            </div>
            <div class="text-[10px] text-slate-500">
              原價 NT$ {{ (props.task.currentPrice ?? 0).toLocaleString() }}
            </div>
          </div>

          <!-- 預估實收金額 -->
          <div class="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-center">
            <div class="text-[11px] font-semibold text-emerald-800">
              申請預估實收（扣點 {{ totalDeductionPercent }}%）
            </div>
            <div class="mt-1 font-mono text-lg font-extrabold text-emerald-900">
              NT$ {{ proposedSim.estimatedNetTwd.toLocaleString() }}
            </div>
            <div v-if="proposedSim.marginPercent !== undefined" class="text-[10px] font-semibold text-emerald-700">
              預估毛利率：{{ proposedSim.marginPercent }}%
            </div>
          </div>
        </div>

        <!-- 主管核准售價調整輸入框與即時連動試算 -->
        <div
          v-if="props.task.status === 'pending' && !store.isTaskDeleted(props.task.id)"
          class="space-y-3 rounded-xl border p-4"
          :class="adjustedSim.isBelowFloor ? 'border-rose-300 bg-rose-50/70' : 'border-indigo-200 bg-indigo-50/40'"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label class="text-xs font-bold text-slate-800">
              🎯 主管核准售價調整輸入框（修改即時重算實收與毛利率）
            </label>
            <span class="text-[11px] text-slate-500">確認後將以核准調整價正式生效</span>
          </div>

          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label class="text-[11px] font-semibold text-slate-600">核准售價 (NT$)</label>
              <input
                v-model.number="adjustedApprovedPrice"
                type="number"
                min="1"
                class="mt-1 w-full rounded-lg border border-indigo-400 bg-white px-3 py-1.5 font-mono text-sm font-bold text-indigo-900"
              />
            </div>
            <div class="rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
              <div class="text-[10px] text-slate-500">調整後預估實收</div>
              <div class="font-mono text-base font-extrabold text-emerald-700">
                NT$ {{ adjustedSim.estimatedNetTwd.toLocaleString() }}
              </div>
            </div>
            <div class="rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
              <div class="text-[10px] text-slate-500">調整後預估毛利率</div>
              <div
                class="font-mono text-base font-extrabold"
                :class="adjustedSim.isBelowFloor ? 'text-rose-600' : 'text-indigo-700'"
              >
                {{
                  adjustedSim.marginPercent !== undefined
                    ? `${adjustedSim.marginPercent}%`
                    : '🔒 依底線檢核'
                }}
              </div>
            </div>
          </div>

          <div
            v-if="adjustedSim.isBelowFloor"
            class="flex items-center gap-2 rounded-lg bg-rose-100 px-3 py-2 text-xs font-bold text-rose-800"
          >
            <AlertTriangle class="h-4 w-4 shrink-0" />
            🔴 紅燈警告：目前輸入的核准售價低於公司毛利紅線底價，請調高售價或註明特批理由！
          </div>

          <input
            v-model="reviewNote"
            type="text"
            placeholder="輸入簽核批示備註..."
            class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
          />

          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              @click="handleReview('approved')"
            >
              <ThumbsUp class="h-4 w-4" />
              以 NT$ {{ adjustedApprovedPrice.toLocaleString() }} 核准生效
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              @click="handleReview('rejected')"
            >
              <ThumbsDown class="h-4 w-4" />
              退回申請
            </button>
          </div>
        </div>
        <div v-else-if="props.task.reviewNotes" class="rounded-xl bg-slate-100 p-3 text-xs text-slate-700">
          <strong>簽核批示紀錄：</strong>{{ props.task.reviewNotes }}
        </div>
      </div>

      <!-- 業務一鍵回報 -->
      <div v-if="props.task.salesChecklist" class="mt-4 rounded-xl border border-slate-200 p-4">
        <div class="text-xs font-bold text-slate-900">✅ 業務一鍵執行回報閉環</div>
        <div class="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold"
            :class="
              props.task.salesChecklist.sent
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-600'
            "
            @click="store.toggleSalesChecklist(props.task.id, 'sent')"
          >
            <CheckCircle2 class="h-4 w-4" />
            {{ props.task.salesChecklist.sent ? '已發送給客戶' : '標記已發送' }}
          </button>
          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold"
            :class="
              props.task.salesChecklist.clientConfirmed
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-600'
            "
            @click="store.toggleSalesChecklist(props.task.id, 'clientConfirmed')"
          >
            <CheckCircle2 class="h-4 w-4" />
            {{ props.task.salesChecklist.clientConfirmed ? '客戶已確認' : '標記客戶確認' }}
          </button>
          <button
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-xl border p-2.5 text-xs font-semibold"
            :class="
              props.task.salesChecklist.photoUploaded
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white text-slate-600'
            "
            @click="store.toggleSalesChecklist(props.task.id, 'photoUploaded')"
          >
            <Camera class="h-4 w-4" />
            {{ props.task.salesChecklist.photoUploaded ? '曝光照已上傳' : '上傳曝光照' }}
          </button>
        </div>
        <div v-if="props.task.salesChecklist.photoLabel" class="mt-2 text-[11px] font-medium text-emerald-700">
          📎 附件：{{ props.task.salesChecklist.photoLabel }}
        </div>
      </div>

      <!-- 搭贈品庫存連動 -->
      <div
        v-if="props.task.giftStockNote"
        class="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900"
      >
        <PackageCheck class="h-4 w-4 text-emerald-600" />
        {{ props.task.giftStockNote }}
      </div>

      <!-- 新品進倉 5 階段里程碑 -->
      <div v-if="props.task.milestones" class="mt-4 space-y-2">
        <h4 class="text-xs font-bold text-slate-900">🚀 新品進倉 5 階段里程碑（點擊切換）</h4>
        <button
          v-for="(m, idx) in props.task.milestones"
          :key="m.stage"
          type="button"
          class="flex w-full items-center justify-between rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition"
          :class="
            m.done
              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          "
          @click="store.toggleMilestone(props.task.id, idx)"
        >
          <span>{{ m.stage }}</span>
          <span class="font-bold">{{ m.done ? '✅ 完成' : '⏳ 待辦' }}</span>
        </button>
      </div>
    </template>
  </div>
</template>
