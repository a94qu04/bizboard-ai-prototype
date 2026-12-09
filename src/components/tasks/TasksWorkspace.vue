<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  Archive,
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
const editingTaskId = ref<string | null>(null)

// 響應來自首頁雷達/檔期專案/新品上市的跳轉定位
watch(
  () => store.focusedTaskId,
  (id) => {
    if (!id) return
    const target = store.tasks.find((t) => t.id === id)
    if (target) {
      if (target.isDeleted) listTab.value = 'deleted'
      else if (target.isArchived) listTab.value = 'archived'
      else listTab.value = 'active'
      selectedTaskId.value = target.id
    }
    store.focusedTaskId = null
  },
  { immediate: true }
)

const filteredTasks = computed(() => {
  if (listTab.value === 'deleted') {
    return store.tasks.filter((t) => t.isDeleted)
  }
  if (listTab.value === 'archived') {
    return store.tasks.filter((t) => t.isArchived && !t.isDeleted)
  }
  return store.tasks.filter((t) => !t.isArchived && !t.isDeleted)
})

const counts = computed(() => ({
  active: store.tasks.filter((t) => !t.isArchived && !t.isDeleted).length,
  archived: store.tasks.filter((t) => t.isArchived && !t.isDeleted).length,
  deleted: store.tasks.filter((t) => t.isDeleted).length,
}))

const selectedTask = computed<TaskItem | undefined>(
  () =>
    filteredTasks.value.find((t) => t.id === selectedTaskId.value) ??
    filteredTasks.value[0]
)

function selectTask(id: string) {
  selectedTaskId.value = id
  if (editingTaskId.value && editingTaskId.value !== id) {
    editingTaskId.value = null
  }
}

function startEdit(task: TaskItem) {
  selectedTaskId.value = task.id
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
    <!-- 頂部標題與「進行中 / 已封存 / 回收區」分頁（已精簡刪除全部任務卡片視圖模式） -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
      <div class="flex items-center gap-2">
        <ClipboardCheck class="h-5 w-5 text-indigo-600" />
        <h2 class="text-base font-bold text-slate-900">雙欄查核工作台（簽核與回報追蹤）</h2>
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

    <!-- 雙欄查核工作台（桌面雙欄 / 窄螢幕 < 768px 卡片下方 Inline Accordion） -->
    <div class="grid grid-cols-1 gap-5 md:grid-cols-5">
      <!-- 左欄：任務卡片清單 -->
      <div class="space-y-3 md:col-span-2">
        <div
          v-if="filteredTasks.length === 0"
          class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500"
        >
          目前此分頁無任務項目
        </div>

        <div v-for="t in filteredTasks" :key="t.id" class="space-y-2">
          <div
            class="cursor-pointer rounded-2xl border bg-white p-4 transition hover:shadow-sm"
            :class="
              selectedTask?.id === t.id
                ? 'border-indigo-500 ring-2 ring-indigo-100'
                : 'border-slate-200'
            "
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
              class="mt-2 flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-800"
            >
              <Eye class="h-3.5 w-3.5 shrink-0" />
              {{ t.readReceipt.clientName }} 已讀 {{ t.readReceipt.openCount }} 次（{{ t.readReceipt.openedAt }}）
            </div>

            <!-- 卡片層級操作列：編輯 / 刪除 / 復原 / 封存 -->
            <div class="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5" @click.stop>
              <button
                v-if="!t.isDeleted"
                type="button"
                class="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                @click="startEdit(t)"
              >
                <Pencil class="h-3 w-3" />
                編輯
              </button>

              <button
                v-if="!t.isDeleted"
                type="button"
                class="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-800"
                @click="store.toggleArchiveTask(t.id)"
              >
                <Archive class="h-3 w-3" />
                {{ t.isArchived ? '取消封存' : '封存' }}
              </button>

              <button
                v-if="t.isDeleted || t.isArchived || t.previousSnapshot"
                type="button"
                class="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                @click="store.restoreTask(t.id)"
              >
                <RotateCcw class="h-3 w-3" />
                復原
              </button>

              <button
                v-if="!t.isDeleted"
                type="button"
                class="ml-auto inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                @click="store.softDeleteTask(t.id)"
              >
                <Trash2 class="h-3 w-3" />
                刪除
              </button>
            </div>
          </div>

          <!-- 窄螢幕 (< 768px)：內嵌展開於該張卡片正下方 (Inline Accordion) -->
          <div v-if="selectedTask?.id === t.id" class="md:hidden">
            <TaskDetailPanel
              :task="t"
              :is-editing="editingTaskId === t.id"
              @done-edit="editingTaskId = null"
            />
          </div>
        </div>
      </div>

      <!-- 右欄：寬螢幕 (>= 768px) 雙欄查核詳情主面板 -->
      <div class="hidden md:col-span-3 md:block">
        <TaskDetailPanel
          v-if="selectedTask"
          :task="selectedTask"
          :is-editing="editingTaskId === selectedTask.id"
          @done-edit="editingTaskId = null"
        />
      </div>
    </div>
  </div>
</template>
