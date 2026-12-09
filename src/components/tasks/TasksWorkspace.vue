<script setup lang="ts">
import { computed, nextTick, onMounted, onUpdated, ref, watch } from 'vue'
import {
  Archive,
  ChevronUp,
  ClipboardCheck,
  Eye,
  Pencil,
  RotateCcw,
  ShieldAlert,
  Trash2,
} from 'lucide-vue-next'
import TaskDetailPanel from '@/components/tasks/TaskDetailPanel.vue'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { TaskItem } from '@/types/domain'

const store = useBizBoardStore()

const listTab = ref<'active' | 'archived' | 'deleted'>('active')
const selectedTaskId = ref<string>(store.tasks[0]?.id ?? '')
const mobileExpandedTaskId = ref<string | null>(null)
const editingTaskId = ref<string | null>(null)

// 桌面版 (>= 768px) 右側詳情與左側選中卡片同高度對齊量測
const leftColRef = ref<HTMLElement | null>(null)
const cardElMap = ref<Record<string, HTMLElement | null>>({})
const detailOffsetTop = ref<number>(0)

function setCardRef(id: string, el: unknown) {
  if (el instanceof HTMLElement) {
    cardElMap.value[id] = el
  } else {
    delete cardElMap.value[id]
  }
}

function updateDetailAlignment() {
  const activeId = selectedTask.value?.id
  if (!activeId) {
    detailOffsetTop.value = 0
    return
  }
  const cardEl = cardElMap.value[activeId]
  const containerEl = leftColRef.value
  if (cardEl && containerEl) {
    detailOffsetTop.value = Math.max(0, cardEl.offsetTop)
  } else {
    detailOffsetTop.value = 0
  }
}

// 響應來自首頁雷達/檔期專案/新品上市的跳轉定位
watch(
  () => store.focusedTaskId,
  (id) => {
    if (!id) return
    const target = store.tasks.find((t) => t.id === id)
    if (target) {
      if (store.isTaskDeleted(target.id)) listTab.value = 'deleted'
      else if (store.isTaskArchived(target.id)) listTab.value = 'archived'
      else listTab.value = 'active'
      selectedTaskId.value = target.id
      mobileExpandedTaskId.value = target.id
    }
    store.focusedTaskId = null
  },
  { immediate: true }
)

const filteredTasks = computed(() => {
  if (listTab.value === 'deleted') {
    return store.tasks.filter((t) => store.isTaskDeleted(t.id))
  }
  if (listTab.value === 'archived') {
    return store.tasks.filter(
      (t) => store.isTaskArchived(t.id) && !store.isTaskDeleted(t.id)
    )
  }
  return store.tasks.filter(
    (t) => !store.isTaskArchived(t.id) && !store.isTaskDeleted(t.id)
  )
})

const counts = computed(() => ({
  active: store.tasks.filter(
    (t) => !store.isTaskArchived(t.id) && !store.isTaskDeleted(t.id)
  ).length,
  archived: store.tasks.filter(
    (t) => store.isTaskArchived(t.id) && !store.isTaskDeleted(t.id)
  ).length,
  deleted: store.tasks.filter((t) => store.isTaskDeleted(t.id)).length,
}))

const selectedTask = computed<TaskItem | undefined>(
  () =>
    filteredTasks.value.find((t) => t.id === selectedTaskId.value) ??
    filteredTasks.value[0]
)

watch([selectedTask, listTab, () => store.activeRole], async () => {
  await nextTick()
  updateDetailAlignment()
})

onMounted(async () => {
  await nextTick()
  updateDetailAlignment()
})

onUpdated(() => {
  updateDetailAlignment()
})

function selectTask(id: string) {
  selectedTaskId.value = id
  mobileExpandedTaskId.value = id
  if (editingTaskId.value && editingTaskId.value !== id) {
    editingTaskId.value = null
  }
}

function collapseMobileTask() {
  mobileExpandedTaskId.value = null
  editingTaskId.value = null
}

function startEdit(task: TaskItem) {
  selectedTaskId.value = task.id
  mobileExpandedTaskId.value = task.id
  editingTaskId.value = task.id
}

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
</script>

<template>
  <div class="space-y-4">
    <!-- 頂部標題與個人「日常待辦 / 已封存 / 回收區」分頁 -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
      <div class="flex flex-wrap items-center gap-2">
        <ClipboardCheck class="h-5 w-5 text-indigo-600" />
        <h2 class="text-base font-bold text-slate-900">雙欄查核工作台</h2>
        <span class="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
          個人封存/刪除視圖：{{ store.currentUser.name }}
        </span>
      </div>
      <div class="flex items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs font-semibold">
        <button
          type="button"
          class="rounded-md px-3 py-1 transition"
          :class="listTab === 'active' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'"
          @click="listTab = 'active'"
        >
          日常待辦 ({{ counts.active }})
        </button>
        <button
          type="button"
          class="rounded-md px-3 py-1 transition"
          :class="listTab === 'archived' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'"
          @click="listTab = 'archived'"
        >
          📦 已封存 ({{ counts.archived }})
        </button>
        <button
          type="button"
          class="rounded-md px-3 py-1 transition"
          :class="listTab === 'deleted' ? 'bg-white text-rose-700 shadow-sm' : 'text-slate-600'"
          @click="listTab = 'deleted'"
        >
          🗑️ 回收區 ({{ counts.deleted }})
        </button>
      </div>
    </div>

    <!-- 雙欄查核工作台（桌面雙欄同高度對齊 + 同群組底色 / 手機展開置頂單行標題 + 同群組底色） -->
    <div class="grid grid-cols-1 gap-5 md:grid-cols-5 md:items-start">
      <!-- 左欄：任務卡片清單 -->
      <div ref="leftColRef" class="relative space-y-3 md:col-span-2">
        <div
          v-if="filteredTasks.length === 0"
          class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500"
        >
          目前此分頁無任務項目
        </div>

        <div
          v-for="t in filteredTasks"
          :key="t.id"
          :ref="(el) => setCardRef(t.id, el)"
        >
          <!-- 手機版 (< 768px) 展開中：收縮為單行置頂標題列 + 下方詳情（同群組底色與外框） -->
          <div
            v-if="mobileExpandedTaskId === t.id"
            class="overflow-visible rounded-2xl border-2 border-indigo-400 bg-indigo-50/90 shadow-md dark:border-indigo-500 dark:bg-indigo-950/60 md:hidden"
          >
            <button
              type="button"
              class="sticky top-0 z-20 flex w-full items-center justify-between gap-2 rounded-t-2xl border-b border-indigo-300/80 bg-indigo-100 px-4 py-3 text-left transition hover:bg-indigo-200/70 dark:border-indigo-700 dark:bg-indigo-950"
              @click="collapseMobileTask"
            >
              <div class="flex min-w-0 flex-1 items-center gap-2">
                <span
                  class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                  :class="statusBadge(t.status).cls"
                >
                  {{ statusBadge(t.status).label }}
                </span>
                <span class="truncate text-sm font-bold text-indigo-950 dark:text-indigo-100">
                  {{ t.title }}
                </span>
              </div>
              <span class="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                收合
                <ChevronUp class="h-4 w-4" />
              </span>
            </button>

            <TaskDetailPanel
              :task="t"
              :is-editing="editingTaskId === t.id"
              embedded
              @done-edit="editingTaskId = null"
            />
          </div>

          <!-- 完整原始任務卡片（桌面版恆顯示；手機版未展開時顯示） -->
          <div
            class="cursor-pointer rounded-2xl border p-4 transition"
            :class="[
              mobileExpandedTaskId === t.id ? 'hidden md:block' : 'block',
              selectedTask?.id === t.id
                ? 'border-2 border-indigo-400 bg-indigo-50/90 shadow-md dark:border-indigo-500 dark:bg-indigo-950/60'
                : 'border-slate-200 bg-white hover:shadow-sm',
            ]"
            @click="selectTask(t.id)"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="rounded-full px-2 py-0.5 text-[11px] font-bold" :class="statusBadge(t.status).cls">
                {{ statusBadge(t.status).label }}
              </span>
              <span class="text-[11px] font-semibold text-slate-500">{{ t.slaLabel }} · {{ t.dueAt }}</span>
            </div>

            <h3 class="mt-2 text-sm font-bold text-slate-900">{{ t.title }}</h3>
            <p class="mt-1 line-clamp-2 text-xs text-slate-600">{{ t.description }}</p>

            <div class="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
              <span>申請：{{ t.creatorName }}</span>
              <span>｜ 負責：{{ t.assigneeName }}</span>
              <span
                v-if="t.internSafetyLocked"
                class="inline-flex items-center gap-1 rounded bg-rose-100 px-1.5 py-0.5 font-bold text-rose-700"
              >
                <ShieldAlert class="h-3 w-3" />
                安全鎖
              </span>
            </div>

            <div
              v-if="t.readReceipt"
              class="mt-2 flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-800 dark:bg-sky-950/50 dark:text-sky-200"
            >
              <Eye class="h-3.5 w-3.5 shrink-0" />
              {{ t.readReceipt.clientName }} 已讀 {{ t.readReceipt.openCount }} 次（{{ t.readReceipt.openedAt }}）
            </div>

            <!-- 卡片層級操作列：編輯 / 封存 / 復原 / 刪除（封存與刪除依個人獨立紀錄） -->
            <div class="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2.5" @click.stop>
              <button
                v-if="!store.isTaskDeleted(t.id)"
                type="button"
                class="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                @click="startEdit(t)"
              >
                <Pencil class="h-3 w-3" />
                編輯
              </button>

              <button
                v-if="!store.isTaskDeleted(t.id)"
                type="button"
                class="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white/90 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-800"
                @click="store.toggleArchiveTask(t.id)"
              >
                <Archive class="h-3 w-3" />
                {{ store.isTaskArchived(t.id) ? '取消封存' : '封存' }}
              </button>

              <button
                v-if="store.isTaskDeleted(t.id) || store.isTaskArchived(t.id) || t.previousSnapshot"
                type="button"
                class="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                @click="store.restoreTask(t.id)"
              >
                <RotateCcw class="h-3 w-3" />
                復原
              </button>

              <button
                v-if="!store.isTaskDeleted(t.id)"
                type="button"
                class="ml-auto inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                @click="store.softDeleteTask(t.id)"
              >
                <Trash2 class="h-3 w-3" />
                刪除
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 右欄：寬螢幕 (>= 768px) 雙欄查核詳情主面板（與左側選中卡片同高度對齊 + 一致群組底色） -->
      <div class="hidden md:col-span-3 md:block">
        <div
          v-if="selectedTask"
          class="transition-[margin] duration-200 ease-out"
          :style="{ marginTop: `${detailOffsetTop}px` }"
        >
          <TaskDetailPanel
            :task="selectedTask"
            :is-editing="editingTaskId === selectedTask.id"
            group-surface
            @done-edit="editingTaskId = null"
          />
        </div>
      </div>
    </div>
  </div>
</template>
