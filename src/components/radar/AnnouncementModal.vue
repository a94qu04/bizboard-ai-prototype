<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Megaphone, Pin, Save, X } from 'lucide-vue-next'
import {
  ANNOUNCEMENT_LEVEL_LIST,
  ANNOUNCEMENT_TARGET_TABS,
} from '@/core/announcementEngine'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type {
  Announcement,
  AnnouncementLevel,
  AnnouncementTargetTab,
} from '@/types/domain'

const props = defineProps<{
  editingAnnouncement?: Announcement | null
}>()

const emit = defineEmits<{
  close: []
}>()

const store = useBizBoardStore()

const isEditMode = computed(() => Boolean(props.editingAnnouncement))

const title = ref('')
const level = ref<AnnouncementLevel>('warning')
const pinned = ref(true)
const expiresAt = ref('')
const content = ref('')
const targetTab = ref<'' | AnnouncementTargetTab>('')
const errorMsg = ref('')

watch(
  () => props.editingAnnouncement,
  (ann) => {
    if (ann) {
      title.value = ann.title
      level.value = ann.level
      pinned.value = ann.pinned
      expiresAt.value = ann.expiresAt ?? ''
      content.value = ann.content
      targetTab.value = ann.targetTab ?? ''
    } else {
      title.value = ''
      level.value = 'warning'
      pinned.value = true
      expiresAt.value = ''
      content.value = ''
      targetTab.value = ''
    }
    errorMsg.value = ''
  },
  { immediate: true }
)

function handleSubmit() {
  errorMsg.value = ''
  if (!title.value.trim()) {
    errorMsg.value = '請填寫佈告標題（必填）。'
    return
  }

  const payload = {
    title: title.value,
    level: level.value,
    pinned: pinned.value,
    expiresAt: expiresAt.value || undefined,
    content: content.value,
    targetTab: targetTab.value || undefined,
  }

  const res = props.editingAnnouncement
    ? store.updateAnnouncement(props.editingAnnouncement.id, payload)
    : store.addAnnouncement(payload)

  if (!res.ok) {
    errorMsg.value = res.message || '儲存失敗，請確認權限與欄位內容。'
    return
  }

  emit('close')
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm sm:p-6"
    @click.self="emit('close')"
  >
    <div
      class="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-600 dark:bg-[#1E293B]"
    >
      <!-- 固定置頂標題列（確保 ✕ 不被捲動覆蓋） -->
      <div
        class="relative z-20 flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-600 dark:bg-slate-800"
      >
        <div class="flex items-center gap-2">
          <Megaphone class="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <h3 class="text-base font-bold text-slate-900 dark:text-slate-50">
            {{ isEditMode ? '編輯公司佈告' : '發布公司佈告' }}
          </h3>
        </div>
        <button
          type="button"
          aria-label="關閉視窗"
          class="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          @click="emit('close')"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <!-- 可捲動表單區 -->
      <form
        class="min-h-0 flex-1 space-y-4 overflow-y-auto p-6 text-xs"
        @submit.prevent="handleSubmit"
      >
        <div
          v-if="errorMsg"
          class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 font-medium text-rose-700 dark:border-rose-500/50 dark:bg-rose-950/50 dark:text-rose-200"
        >
          {{ errorMsg }}
        </div>

        <!-- 佈告標題（必填） -->
        <div>
          <label class="font-semibold text-slate-700 dark:text-slate-200">
            佈告標題 <span class="text-rose-600 dark:text-rose-400">*</span>
          </label>
          <input
            v-model="title"
            type="text"
            maxlength="120"
            placeholder="例如：【重要】雙 12 檔期回價確認與截圖回報"
            class="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <!-- 重要等級標籤（必選） -->
        <div>
          <label class="font-semibold text-slate-700 dark:text-slate-200">
            重要等級標籤 <span class="text-rose-600 dark:text-rose-400">*</span>
          </label>
          <div class="mt-1.5 grid grid-cols-3 gap-2">
            <button
              v-for="item in ANNOUNCEMENT_LEVEL_LIST"
              :key="item.value"
              type="button"
              class="rounded-lg border px-3 py-2 text-center font-bold transition"
              :class="
                level === item.value
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-500/30 dark:border-indigo-400 dark:bg-indigo-500/25 dark:text-indigo-100'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-[#131B2E] dark:text-slate-300 dark:hover:bg-slate-700'
              "
              @click="level = item.value"
            >
              {{ item.label }}
            </button>
          </div>
        </div>

        <!-- 是否設為置頂（開關 Toggle） -->
        <div
          class="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 dark:border-slate-600 dark:bg-[#131B2E]"
        >
          <div class="flex items-center gap-2">
            <Pin class="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <div>
              <div class="font-semibold text-slate-800 dark:text-slate-100">是否設為置頂</div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400">
                開啟後此公告將永遠排在列表最上方
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="pinned"
            class="relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors"
            :class="pinned ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-600'"
            @click="pinned = !pinned"
          >
            <span
              class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
              :class="pinned ? 'translate-x-6' : 'translate-x-1'"
            />
          </button>
        </div>

        <!-- 自動下架日期 & 關聯跳轉工作區 -->
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <div class="flex items-center justify-between">
              <label class="font-semibold text-slate-700 dark:text-slate-200">
                自動下架日期（選填）
              </label>
              <button
                v-if="expiresAt"
                type="button"
                class="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-300"
                @click="expiresAt = ''"
              >
                清除日期
              </button>
            </div>
            <input
              v-model="expiresAt"
              type="date"
              class="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-[#0F172A] dark:text-slate-100"
            />
            <p class="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              超過此日期後公告將自動從雷達隱藏
            </p>
          </div>

          <div>
            <label class="font-semibold text-slate-700 dark:text-slate-200">
              關聯跳轉工作區（選填）
            </label>
            <select
              v-model="targetTab"
              class="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-[#0F172A] dark:text-slate-100"
            >
              <option
                v-for="opt in ANNOUNCEMENT_TARGET_TABS"
                :key="opt.value || 'none'"
                :value="opt.value"
              >
                {{ opt.label }}
              </option>
            </select>
            <p class="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              設定後公告卡片將附帶快捷跳轉按鈕
            </p>
          </div>
        </div>

        <!-- 佈告詳細內容 -->
        <div>
          <label class="font-semibold text-slate-700 dark:text-slate-200">
            佈告詳細內容
          </label>
          <textarea
            v-model="content"
            rows="5"
            placeholder="輸入詳細說明、注意事項或作業時程（支援多行換行）..."
            class="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-600 dark:bg-[#0F172A] dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>

        <!-- 發布人資訊預覽 -->
        <div
          class="rounded-lg bg-slate-100/80 px-3 py-2 text-[11px] text-slate-600 dark:bg-slate-800/80 dark:text-slate-300"
        >
          發布 / 更新身分：<strong>{{ store.currentUser.name }} · {{ store.currentUser.roleLabel }}</strong>
        </div>

        <!-- 底部按鈕列 -->
        <div
          class="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-700"
        >
          <button
            type="button"
            class="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            @click="emit('close')"
          >
            取消
          </button>
          <button
            type="submit"
            class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Save class="h-4 w-4" />
            {{ isEditMode ? '儲存變更' : '立即發布佈告' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
