<script setup lang="ts">
import { computed } from 'vue'
import {
  Activity,
  Box,
  ClipboardCheck,
  Handshake,
  Settings,
} from 'lucide-vue-next'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { WorkspaceTab } from '@/types/domain'

const store = useBizBoardStore()

const navItems = computed(() => {
  const base: { id: WorkspaceTab; label: string; icon: typeof Activity; badge?: number }[] = [
    {
      id: 'radar',
      label: '雷達',
      icon: Activity,
      badge: store.radarAlerts.filter((a) => a.level === 'red').length,
    },
    { id: 'products', label: '中台', icon: Box },
    {
      id: 'tasks',
      label: '任務',
      icon: ClipboardCheck,
      badge: store.tasks.filter(
        (t) =>
          t.status === 'pending' &&
          !store.isTaskArchived(t.id) &&
          !store.isTaskDeleted(t.id)
      ).length,
    },
    { id: 'crm', label: '客戶', icon: Handshake },
  ]
  if (store.currentPermission.canManageAdminRules) {
    base.push({ id: 'admin', label: '規則', icon: Settings })
  }
  return base
})
</script>

<template>
  <!-- 電腦 / 大螢幕 (>= 768px)：固定貼齊畫面頂部與左側，不隨右側內容捲動 -->
  <aside
    class="hidden md:flex md:h-full md:w-44 lg:w-52 md:shrink-0 md:flex-col md:border-r md:border-slate-200 md:bg-white dark:md:border-slate-700/80 dark:md:bg-[#131B2E]"
  >
    <!-- 左側邊欄品牌 Logo -->
    <div class="flex shrink-0 items-center gap-2.5 border-b border-slate-200 px-3.5 py-3.5 dark:border-slate-700/80">
      <div
        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-xs font-bold text-white shadow-sm"
      >
        智
      </div>
      <div class="min-w-0">
        <div class="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50">
          智能佈告
        </div>
        <div class="truncate text-[10px] font-medium text-slate-500 dark:text-slate-300">
          業務與價格中台
        </div>
      </div>
    </div>

    <!-- 導航清單 -->
    <nav class="flex flex-1 flex-col gap-1.5 overflow-y-auto p-2.5">
      <button
        v-for="item in navItems"
        :key="item.id"
        type="button"
        class="relative flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition"
        :class="
          store.activeTab === item.id
            ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-200 dark:ring-indigo-500/50'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#1E293B] dark:hover:text-white'
        "
        @click="store.activeTab = item.id"
      >
        <span class="flex items-center gap-2.5">
          <component :is="item.icon" class="h-4 w-4 shrink-0" />
          <span>{{ item.label }}</span>
        </span>
        <span
          v-if="item.badge && item.badge > 0"
          class="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white"
        >
          {{ item.badge }}
        </span>
      </button>
    </nav>
  </aside>

  <!-- 手機 / 小螢幕 (< 768px)：固定底部導航列 -->
  <nav
    class="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-1 py-1.5 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] backdrop-blur dark:border-slate-700/80 dark:bg-[#131B2E]/95 md:hidden"
  >
    <button
      v-for="item in navItems"
      :key="item.id"
      type="button"
      class="relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold transition"
      :class="
        store.activeTab === item.id
          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
          : 'text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
      "
      @click="store.activeTab = item.id"
    >
      <div class="relative">
        <component :is="item.icon" class="h-4 w-4" />
        <span
          v-if="item.badge && item.badge > 0"
          class="absolute -right-2.5 -top-1.5 rounded-full bg-rose-500 px-1 text-[9px] font-bold leading-tight text-white"
        >
          {{ item.badge }}
        </span>
      </div>
      <span>{{ item.label }}</span>
    </button>
  </nav>
</template>
