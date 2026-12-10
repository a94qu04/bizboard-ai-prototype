<script setup lang="ts">
import { ref } from 'vue'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Megaphone,
  Pencil,
  Pin,
  Plus,
  Trash2,
  X,
} from 'lucide-vue-next'
import AnnouncementModal from '@/components/radar/AnnouncementModal.vue'
import {
  ANNOUNCEMENT_LEVELS,
  getTargetTabActionLabel,
} from '@/core/announcementEngine'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { Announcement } from '@/types/domain'

const store = useBizBoardStore()

// 預設展開「公司置頂公告」
const isOpen = ref(true)
const showModal = ref(false)
const editingAnnouncement = ref<Announcement | null>(null)
const deletingTarget = ref<Announcement | null>(null)

function openCreateModal() {
  editingAnnouncement.value = null
  showModal.value = true
}

function openEditModal(ann: Announcement) {
  editingAnnouncement.value = ann
  showModal.value = true
}

function closeModal() {
  showModal.value = false
  editingAnnouncement.value = null
}

function requestDelete(ann: Announcement) {
  deletingTarget.value = ann
}

function confirmDelete() {
  if (!deletingTarget.value) return
  store.deleteAnnouncement(deletingTarget.value.id)
  deletingTarget.value = null
}
</script>

<template>
  <section
    class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700/80 dark:bg-[#131B2E]"
  >
    <!-- 區塊標題列 -->
    <div
      class="flex w-full items-center justify-between gap-2 px-5 py-4 transition hover:bg-slate-50/80 dark:hover:bg-[#1E293B]"
    >
      <button
        type="button"
        class="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        @click="isOpen = !isOpen"
      >
        <Megaphone class="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
        <h2 class="truncate text-base font-bold text-slate-900 dark:text-slate-50">
          公司置頂公告
        </h2>
        <span
          class="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200"
        >
          {{ store.visibleAnnouncements.length }} 則公告
        </span>
      </button>

      <div class="flex shrink-0 items-center gap-2">
        <!-- 僅 GM / 業務經理 / PM 可見：發布佈告 -->
        <button
          v-if="store.canManageAnnouncements"
          type="button"
          class="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
          @click.stop="openCreateModal"
        >
          <Plus class="h-3.5 w-3.5" />
          發布佈告
        </button>

        <button
          type="button"
          aria-label="展開或收合公司置頂公告"
          class="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-700"
          @click="isOpen = !isOpen"
        >
          <ChevronUp v-if="isOpen" class="h-4 w-4" />
          <ChevronDown v-else class="h-4 w-4" />
        </button>
      </div>
    </div>

    <!-- 公告列表內容 -->
    <div
      v-if="isOpen"
      class="space-y-3 border-t border-slate-100 p-5 dark:border-slate-700/80"
    >
      <div
        v-if="store.visibleAnnouncements.length === 0"
        class="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-600 dark:bg-[#1E293B]/60 dark:text-slate-400"
      >
        目前沒有進行中的公司公告。
      </div>

      <article
        v-for="ann in store.visibleAnnouncements"
        :key="ann.id"
        class="rounded-xl border bg-slate-50/80 p-4 transition dark:bg-[#1E293B]"
        :class="[
          ANNOUNCEMENT_LEVELS[ann.level].cardBorderClass,
          store.isAnnouncementRead(ann) ? 'opacity-80' : '',
        ]"
      >
        <!-- 卡片頂部：等級標籤、置頂狀態、管理操作按鈕 -->
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <span
              class="rounded-md px-2 py-0.5 text-[11px] font-bold"
              :class="ANNOUNCEMENT_LEVELS[ann.level].badgeClass"
            >
              {{ ANNOUNCEMENT_LEVELS[ann.level].label }}
            </span>

            <span
              v-if="ann.pinned"
              class="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-500/25 dark:text-amber-200"
            >
              <Pin class="h-3 w-3" />
              置頂
            </span>

            <span
              v-if="ann.expiresAt"
              class="rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300"
            >
              下架日：{{ ann.expiresAt }}
            </span>
          </div>

          <!-- 僅 GM / 業務經理 / PM 可見：置頂、編輯、刪除 -->
          <div
            v-if="store.canManageAnnouncements"
            class="flex items-center gap-1"
          >
            <button
              type="button"
              :title="ann.pinned ? '取消置頂' : '設為置頂'"
              class="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition"
              :class="
                ann.pinned
                  ? 'border-amber-300 bg-amber-100 text-amber-900 hover:bg-amber-200 dark:border-amber-500/50 dark:bg-amber-500/25 dark:text-amber-200 dark:hover:bg-amber-500/35'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              "
              @click="store.toggleAnnouncementPin(ann.id)"
            >
              <Pin class="h-3 w-3" />
              <span class="hidden sm:inline">{{ ann.pinned ? '取消置頂' : '置頂' }}</span>
            </button>

            <button
              type="button"
              title="編輯佈告"
              class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              @click="openEditModal(ann)"
            >
              <Pencil class="h-3 w-3" />
              <span class="hidden sm:inline">編輯</span>
            </button>

            <button
              type="button"
              title="刪除佈告"
              class="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2 py-1 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-500/40 dark:bg-slate-800 dark:text-rose-300 dark:hover:bg-rose-950/60"
              @click="requestDelete(ann)"
            >
              <Trash2 class="h-3 w-3" />
              <span class="hidden sm:inline">刪除</span>
            </button>
          </div>
        </div>

        <!-- 標題與多行內容 -->
        <h3 class="mt-2.5 text-sm font-bold text-slate-900 dark:text-slate-50">
          {{ ann.title }}
        </h3>
        <p
          v-if="ann.content"
          class="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-600 dark:text-slate-300"
        >
          {{ ann.content }}
        </p>

        <!-- 卡片頁尾：最後更新時間 + 發布人 + 關聯跳轉 + 標記已讀 -->
        <div
          class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-700/80"
        >
          <div class="text-[11px] text-slate-500 dark:text-slate-300">
            最後更新：{{ ann.updatedAt || ann.publishedAt }} · 發布人：{{ ann.author }}
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              v-if="ann.targetTab"
              type="button"
              class="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-500/40 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30"
              @click="store.activeTab = ann.targetTab!"
            >
              {{ getTargetTabActionLabel(ann.targetTab) }}
              <ArrowRight class="h-3 w-3" />
            </button>

            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition"
              :class="
                store.isAnnouncementRead(ann)
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/50 dark:bg-emerald-500/20 dark:text-emerald-200'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              "
              @click="store.toggleAnnouncementRead(ann.id)"
            >
              <Check class="h-3 w-3" />
              {{ store.isAnnouncementRead(ann) ? '已讀' : '標記已讀' }}
            </button>
          </div>
        </div>
      </article>
    </div>

    <!-- 新增 / 編輯佈告 Modal -->
    <AnnouncementModal
      v-if="showModal"
      :editing-announcement="editingAnnouncement"
      @close="closeModal"
    />

    <!-- 刪除二次確認 Dialog（嚴格遵守頂部 ✕ 置頂防裁切規範） -->
    <div
      v-if="deletingTarget"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      @click.self="deletingTarget = null"
    >
      <div
        class="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-600 dark:bg-[#1E293B]"
      >
        <div
          class="relative z-20 flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5 dark:border-slate-600 dark:bg-slate-800"
        >
          <div class="flex items-center gap-2 text-rose-700 dark:text-rose-300">
            <AlertTriangle class="h-5 w-5 shrink-0" />
            <h3 class="text-sm font-bold">確認刪除公司佈告</h3>
          </div>
          <button
            type="button"
            aria-label="關閉確認視窗"
            class="rounded-lg p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            @click="deletingTarget = null"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <div class="min-h-0 flex-1 space-y-3 overflow-y-auto p-5 text-xs text-slate-700 dark:text-slate-200">
          <p>確定要永久刪除以下公司佈告嗎？此動作將立即同步更新並無法復原。</p>
          <div
            class="rounded-xl border border-rose-200 bg-rose-50/70 p-3 font-bold text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {{ deletingTarget.title }}
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button
              type="button"
              class="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              @click="deletingTarget = null"
            >
              取消
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-rose-700"
              @click="confirmDelete"
            >
              <Trash2 class="h-3.5 w-3.5" />
              確認刪除
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
