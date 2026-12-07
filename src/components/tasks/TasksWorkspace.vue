<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  PackageCheck,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-vue-next'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { TaskItem } from '@/types/domain'

const store = useBizBoardStore()
const selectedTaskId = ref<string>(store.tasks[0]?.id ?? '')
const reviewNote = ref<string>('')
const viewMode = ref<'list' | 'workbench'>('workbench')

const selectedTask = computed<TaskItem | undefined>(
  () => store.tasks.find((t) => t.id === selectedTaskId.value) ?? store.tasks[0]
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

function handleReview(decision: 'approved' | 'rejected') {
  if (!selectedTask.value) return
  store.reviewTask(selectedTask.value.id, decision, reviewNote.value)
  reviewNote.value = ''
}
</script>

<template>
  <div class="space-y-4">
    <!-- 頂部切換列 -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
      <div class="flex items-center gap-2">
        <ClipboardCheck class="h-5 w-5 text-indigo-600" />
        <h2 class="text-base font-bold text-slate-900">任務簽核、業務回報與主管雙欄查核工作台</h2>
      </div>
      <div class="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
        <button
          type="button"
          class="rounded-md px-3 py-1"
          :class="viewMode === 'workbench' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'"
          @click="viewMode = 'workbench'"
        >
          雙欄查核工作台
        </button>
        <button
          type="button"
          class="rounded-md px-3 py-1"
          :class="viewMode === 'list' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'"
          @click="viewMode = 'list'"
        >
          全部任務卡片
        </button>
      </div>
    </div>

    <!-- 雙欄查核工作台 / 全部列表 -->
    <div
      class="grid gap-5"
      :class="viewMode === 'workbench' ? 'grid-cols-1 lg:grid-cols-5' : 'grid-cols-1'"
    >
      <!-- 左欄：任務佇列 -->
      <div class="space-y-3" :class="viewMode === 'workbench' ? 'lg:col-span-2' : ''">
        <div
          v-for="t in store.tasks"
          :key="t.id"
          class="cursor-pointer rounded-2xl border bg-white p-4 transition hover:shadow-sm"
          :class="
            selectedTask?.id === t.id && viewMode === 'workbench'
              ? 'border-indigo-500 ring-2 ring-indigo-100'
              : 'border-slate-200'
          "
          @click="selectedTaskId = t.id"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="statusBadge(t.status).cls">
              {{ statusBadge(t.status).label }}
            </span>
            <span class="text-[11px] font-semibold text-slate-500">{{ t.slaLabel }} · {{ t.dueAt }}</span>
          </div>

          <h3 class="mt-2 text-sm font-bold text-slate-900">{{ t.title }}</h3>
          <p class="mt-1 text-xs text-slate-600">{{ t.description }}</p>

          <div class="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
            <span>申請：{{ t.creatorName }}</span>
            <span>｜ 負責：{{ t.assigneeName }}</span>
            <span
              v-if="t.internSafetyLocked"
              class="inline-flex items-center gap-1 rounded bg-rose-100 px-1.5 py-0.5 font-bold text-rose-700"
            >
              <ShieldAlert class="h-3 w-3" />
              實習生安全鎖
            </span>
          </div>

          <!-- 報價單已讀追蹤提示 -->
          <div
            v-if="t.readReceipt"
            class="mt-2.5 flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1.5 text-[11px] font-medium text-sky-800"
          >
            <Eye class="h-3.5 w-3.5" />
            報價單已讀追蹤：{{ t.readReceipt.clientName }} 已開啟
            <strong>{{ t.readReceipt.openCount }} 次</strong>（最後開啟：{{ t.readReceipt.openedAt }}）
          </div>
        </div>
      </div>

      <!-- 右欄：主管雙欄查核與業務一鍵回報詳情 -->
      <div
        v-if="selectedTask && viewMode === 'workbench'"
        class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3"
      >
        <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <span class="rounded-full px-2.5 py-0.5 text-xs font-bold" :class="statusBadge(selectedTask.status).cls">
              {{ statusBadge(selectedTask.status).label }}
            </span>
            <h3 class="mt-2 text-lg font-bold text-slate-900">{{ selectedTask.title }}</h3>
            <p class="mt-1 text-xs text-slate-600">{{ selectedTask.description }}</p>
          </div>
        </div>

        <!-- 調價對照與主管核准/退回 -->
        <div v-if="selectedTask.type === 'price_approval'" class="mt-5 space-y-4">
          <div class="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
            <div>
              <div class="text-xs text-slate-500">現行通路價</div>
              <div class="mt-1 font-mono text-xl font-bold text-slate-700">
                NT$ {{ (selectedTask.currentPrice ?? 0).toLocaleString() }}
              </div>
            </div>
            <div>
              <div class="text-xs text-indigo-600">申請調整為</div>
              <div class="mt-1 font-mono text-xl font-extrabold text-indigo-700">
                NT$ {{ (selectedTask.proposedPrice ?? 0).toLocaleString() }}
              </div>
            </div>
          </div>

          <div v-if="selectedTask.status === 'pending'" class="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
            <label class="block text-xs font-bold text-slate-700">主管簽核批示（需業務經理 / PM / GM 權限）</label>
            <input
              v-model="reviewNote"
              type="text"
              placeholder="輸入核准或退回備註..."
              class="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <div class="flex gap-2">
              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                @click="handleReview('approved')"
              >
                <ThumbsUp class="h-4 w-4" />
                核准調價並同步中台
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
          <div v-else-if="selectedTask.reviewNotes" class="rounded-xl bg-slate-100 p-3 text-xs text-slate-700">
            <strong>簽核批示紀錄：</strong>{{ selectedTask.reviewNotes }}
          </div>
        </div>

        <!-- 業務一鍵回報（已發送 / 客戶確認 / 上傳曝光照） -->
        <div v-if="selectedTask.salesChecklist" class="mt-5 rounded-xl border border-slate-200 p-4">
          <div class="flex items-center justify-between">
            <h4 class="text-xs font-bold text-slate-900">✅ 業務一鍵執行回報閉環</h4>
            <span class="text-[11px] text-slate-500">點擊即可即時回報進度</span>
          </div>
          <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button
              type="button"
              class="flex items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition"
              :class="
                selectedTask.salesChecklist.sent
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              "
              @click="store.toggleSalesChecklist(selectedTask.id, 'sent')"
            >
              <CheckCircle2 class="h-4 w-4" />
              {{ selectedTask.salesChecklist.sent ? '已發送給客戶' : '標記已發送' }}
            </button>
            <button
              type="button"
              class="flex items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition"
              :class="
                selectedTask.salesChecklist.clientConfirmed
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              "
              @click="store.toggleSalesChecklist(selectedTask.id, 'clientConfirmed')"
            >
              <CheckCircle2 class="h-4 w-4" />
              {{ selectedTask.salesChecklist.clientConfirmed ? '客戶已確認' : '標記客戶確認' }}
            </button>
            <button
              type="button"
              class="flex items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition"
              :class="
                selectedTask.salesChecklist.photoUploaded
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              "
              @click="store.toggleSalesChecklist(selectedTask.id, 'photoUploaded')"
            >
              <Camera class="h-4 w-4" />
              {{ selectedTask.salesChecklist.photoUploaded ? '曝光照已上傳' : '上傳曝光照' }}
            </button>
          </div>
          <div
            v-if="selectedTask.salesChecklist.photoLabel"
            class="mt-2 text-[11px] font-medium text-emerald-700"
          >
            📎 附件：{{ selectedTask.salesChecklist.photoLabel }}
          </div>
        </div>

        <!-- 搭贈品庫存連動檢查 -->
        <div
          v-if="selectedTask.giftStockNote"
          class="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900"
        >
          <PackageCheck class="h-4 w-4 text-emerald-600" />
          {{ selectedTask.giftStockNote }}
        </div>

        <!-- 新品進倉 5 階段里程碑 -->
        <div v-if="selectedTask.milestones" class="mt-5 space-y-2">
          <h4 class="text-xs font-bold text-slate-900">🚀 新品進倉 5 階段里程碑（點擊切換完成狀態）</h4>
          <button
            v-for="(m, idx) in selectedTask.milestones"
            :key="m.stage"
            type="button"
            class="flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left text-xs font-medium transition"
            :class="
              m.done
                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            "
            @click="store.toggleMilestone(selectedTask.id, idx)"
          >
            <span>{{ m.stage }}</span>
            <span class="font-bold">{{ m.done ? '✅ 完成' : '⏳ 待辦' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
