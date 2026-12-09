<script setup lang="ts">
import { computed } from 'vue'
import {
  Activity,
  Box,
  ClipboardCheck,
  Handshake,
  RotateCcw,
  Settings,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-vue-next'
import { DEMO_USERS, ROLE_ORDER } from '@/config/roles'
import { useBizBoardStore } from '@/stores/useBizBoardStore'
import type { WorkspaceTab } from '@/types/domain'

const store = useBizBoardStore()

const navItems = computed(() => {
  const base: { id: WorkspaceTab; label: string; icon: typeof Activity; badge?: number }[] = [
    {
      id: 'radar',
      label: '今日作戰雷達',
      icon: Activity,
      badge: store.radarAlerts.filter((a) => a.level === 'red').length,
    },
    { id: 'products', label: '商品與通路價格中台', icon: Box },
    {
      id: 'tasks',
      label: '任務簽核與回報追蹤',
      icon: ClipboardCheck,
      badge: store.tasks.filter((t) => t.status === 'pending' && !t.isArchived && !t.isDeleted).length,
    },
    { id: 'crm', label: '客戶與競品情報庫', icon: Handshake },
  ]
  if (store.currentPermission.canManageAdminRules) {
    base.push({ id: 'admin', label: '企業規則後台', icon: Settings })
  }
  return base
})
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
    <!-- 第一層：即時職級角色切換器與資安隔離狀態 -->
    <div class="border-b border-slate-100 bg-slate-900 px-4 py-2 text-white">
      <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-xs">
          <span class="rounded bg-indigo-500/20 px-2 py-0.5 font-semibold text-indigo-200">
            即時職級角色切換器
          </span>
          <div class="flex flex-wrap items-center gap-1">
            <button
              v-for="roleId in ROLE_ORDER"
              :key="roleId"
              type="button"
              class="rounded-md px-2.5 py-1 text-xs font-medium transition"
              :class="
                store.activeRole === roleId
                  ? 'bg-indigo-500 text-white shadow-sm ring-1 ring-indigo-300'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
              "
              @click="store.switchRole(roleId)"
            >
              {{ DEMO_USERS[roleId].roleLabel }}
            </button>
          </div>
        </div>

        <div class="flex items-center gap-2 text-xs">
          <span
            v-if="store.hasVaultAccess"
            class="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 font-medium text-amber-300 ring-1 ring-amber-400/40"
          >
            <ShieldAlert class="h-3.5 w-3.5" />
            finance_vault 已解鎖（防拍浮水印啟用）
          </span>
          <span
            v-else
            class="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-medium text-emerald-300 ring-1 ring-emerald-400/40"
          >
            <ShieldCheck class="h-3.5 w-3.5" />
            ACL 資料層隔離中（機密區完全隱藏）
          </span>
          <button
            type="button"
            title="重置預設範例資料"
            class="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-slate-300 hover:bg-slate-700 hover:text-white"
            @click="store.resetDemoData()"
          >
            <RotateCcw class="h-3.5 w-3.5" />
            重置資料
          </button>
        </div>
      </div>
    </div>

    <!-- 第二層：品牌 Logo + 4 大核心工作區導覽 -->
    <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div class="flex items-center gap-3">
        <div
          class="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 font-bold text-white shadow-sm"
        >
          BB
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-base font-bold tracking-tight text-slate-900">
              BizBoard AI
            </h1>
            <span class="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
              企業業務價格與智慧佈告欄中台
            </span>
          </div>
          <p class="text-xs text-slate-500">
            {{ store.currentPermission.description }}
          </p>
        </div>
      </div>

      <nav class="flex flex-wrap items-center gap-1">
        <button
          v-for="item in navItems"
          :key="item.id"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition"
          :class="
            store.activeTab === item.id
              ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          "
          @click="store.activeTab = item.id"
        >
          <component :is="item.icon" class="h-4 w-4" />
          <span>{{ item.label }}</span>
          <span
            v-if="item.badge && item.badge > 0"
            class="ml-0.5 rounded-full bg-rose-500 px-1.5 py-0.2 text-[11px] font-bold text-white"
          >
            {{ item.badge }}
          </span>
        </button>
      </nav>
    </div>
  </header>
</template>
