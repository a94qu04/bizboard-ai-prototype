<script setup lang="ts">
import { ref } from 'vue'
import { CalendarClock, MapPin, Plus, Users, X } from 'lucide-vue-next'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const props = defineProps<{
  customerId: string
  customerName: string
}>()

const emit = defineEmits<{ close: [] }>()
const store = useBizBoardStore()

function defaultLocalDateTime(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const dateTime = ref<string>(defaultLocalDateTime())
const location = ref<string>('')
const attendees = ref<string>('')
const summary = ref<string>('')
const decisions = ref<string>('')
const nextFollowUpDate = ref<string>('')
const validationError = ref<string>('')

function handleSubmit() {
  const missing: string[] = []
  if (!dateTime.value.trim()) missing.push('日期時間')
  if (!location.value.trim()) missing.push('地點')
  if (!attendees.value.trim()) missing.push('與會人員')

  if (missing.length > 0) {
    validationError.value = `請填寫必填欄位：${missing.join('、')}`
    return
  }

  validationError.value = ''
  const res = store.addCustomerMeetingRecord(props.customerId, {
    dateTime: dateTime.value,
    location: location.value,
    attendees: attendees.value,
    summary: summary.value,
    decisions: decisions.value,
    nextFollowUpDate: nextFollowUpDate.value,
  })

  if (!res.ok) {
    validationError.value = res.message ?? '新增會議記錄失敗'
    return
  }

  emit('close')
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm sm:p-6">
    <div class="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-600 dark:bg-[#1E293B]">
      <!-- 固定頂部標題列 -->
      <div class="relative z-20 flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-600 dark:bg-slate-800">
        <div>
          <h3 class="text-base font-bold text-slate-900 dark:text-slate-50">＋ 新增會議記錄</h3>
          <p class="text-xs text-slate-500 dark:text-slate-300">對象客戶：{{ props.customerName }}</p>
        </div>
        <button
          type="button"
          class="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          @click="emit('close')"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <form class="min-h-0 flex-1 space-y-4 overflow-y-auto p-6 text-xs" @submit.prevent="handleSubmit">
        <div
          v-if="validationError"
          class="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 font-semibold text-rose-700"
        >
          ⚠️ {{ validationError }}
        </div>

        <!-- 必填區 -->
        <div class="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
          <div class="text-[11px] font-bold text-indigo-800">必填欄位（未填寫不可送出）</div>

          <div>
            <label class="flex items-center gap-1 font-semibold text-slate-700">
              <CalendarClock class="h-3.5 w-3.5 text-indigo-600" />
              日期時間 <span class="text-rose-600">*</span>
            </label>
            <input
              v-model="dateTime"
              type="datetime-local"
              class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label class="flex items-center gap-1 font-semibold text-slate-700">
              <MapPin class="h-3.5 w-3.5 text-indigo-600" />
              地點 <span class="text-rose-600">*</span>
            </label>
            <input
              v-model="location"
              type="text"
              placeholder="例如：客戶總部 3F 會議室 / Google Meet 線上"
              class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label class="flex items-center gap-1 font-semibold text-slate-700">
              <Users class="h-3.5 w-3.5 text-indigo-600" />
              與會人員 <span class="text-rose-600">*</span>
            </label>
            <input
              v-model="attendees"
              type="text"
              placeholder="例如：王小明、客戶採購林經理、PM 林佳穎"
              class="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <!-- 選填區 -->
        <div class="space-y-3">
          <div class="text-[11px] font-bold text-slate-500">選填欄位</div>

          <div>
            <label class="font-semibold text-slate-700">會議摘要（選填）</label>
            <textarea
              v-model="summary"
              rows="2"
              placeholder="紀錄會議重點、客戶回饋或價格討論..."
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label class="font-semibold text-slate-700">決議事項（選填）</label>
            <textarea
              v-model="decisions"
              rows="2"
              placeholder="紀錄雙方共識、分工項目或報價條件..."
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label class="font-semibold text-slate-700">下次跟進日期（選填）</label>
            <input
              v-model="nextFollowUpDate"
              type="date"
              class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div class="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            class="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
            @click="emit('close')"
          >
            取消
          </button>
          <button
            type="submit"
            class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
          >
            <Plus class="h-4 w-4" />
            儲存至互動時間軸
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
