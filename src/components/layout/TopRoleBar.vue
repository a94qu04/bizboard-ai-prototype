<script setup lang="ts">
import {
  ChevronDown,
  ChevronUp,
  Moon,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sun,
} from 'lucide-vue-next'
import { DEMO_USERS, ROLE_ORDER } from '@/config/roles'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const store = useBizBoardStore()
</script>

<template>
  <header
    class="sticky top-0 z-30 shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-700/80 dark:bg-[#131B2E]/95 md:static"
  >
    <!-- 第一層：可收合的職級角色切換器與資安隔離狀態 -->
    <div class="border-b border-slate-800 bg-[#0B1120] px-3 py-2 text-white sm:px-4">
      <div class="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2">
        <!-- 收合狀態：極簡單行當前身分徽章 + 展開按鈕 -->
        <div
          v-if="store.isRoleBarCollapsed"
          class="flex flex-wrap items-center gap-2 text-xs"
        >
          <span
            class="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-2.5 py-0.5 font-semibold text-indigo-200 ring-1 ring-indigo-400/40"
          >
            目前身分：{{ store.currentUser.roleLabel }}（{{ store.currentUser.name }}）
          </span>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-100 transition hover:bg-slate-700"
            @click="store.toggleRoleBarCollapsed()"
          >
            <ChevronDown class="h-3.5 w-3.5 text-indigo-300" />
            <span>切換角色</span>
          </button>
        </div>

        <!-- 展開狀態：完整 9 角色即時切換按鈕 -->
        <div v-else class="flex flex-wrap items-center gap-1.5 text-xs">
          <span class="rounded bg-indigo-500/25 px-2 py-0.5 font-semibold text-indigo-200">
            角色切換
          </span>
          <div class="flex flex-wrap items-center gap-1">
            <button
              v-for="roleId in ROLE_ORDER"
              :key="roleId"
              type="button"
              class="rounded-md px-2 py-1 text-[11px] font-medium transition sm:px-2.5 sm:text-xs"
              :class="
                store.activeRole === roleId
                  ? 'bg-indigo-500 text-white shadow-sm ring-1 ring-indigo-300'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white'
              "
              @click="store.switchRole(roleId)"
            >
              {{ DEMO_USERS[roleId].roleLabel }}
            </button>
          </div>
        </div>

        <!-- 右側工具列：收合按鈕（展開時）、資安狀態、深淺色切換、重置資料 -->
        <div class="flex flex-wrap items-center gap-1.5 text-xs sm:gap-2">
          <span
            v-if="store.hasVaultAccess"
            class="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-medium text-amber-300 ring-1 ring-amber-400/40"
          >
            <ShieldAlert class="h-3.5 w-3.5" />
            <span class="hidden lg:inline">finance_vault 已解鎖（浮水印啟用）</span>
            <span class="lg:hidden">Vault 已解鎖</span>
          </span>
          <span
            v-else
            class="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-400/40"
          >
            <ShieldCheck class="h-3.5 w-3.5" />
            <span class="hidden lg:inline">ACL 資料層隔離中</span>
            <span class="lg:hidden">ACL 隔離</span>
          </span>

          <!-- 黑白（深色 / 淺色）個人化主題切換鈕 -->
          <button
            type="button"
            :title="`為 ${store.currentUser.name} 切換深淺色介面`"
            class="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-100 transition hover:bg-slate-700"
            @click="store.toggleTheme()"
          >
            <Moon v-if="store.currentTheme === 'dark'" class="h-3.5 w-3.5 text-amber-300" />
            <Sun v-else class="h-3.5 w-3.5 text-amber-300" />
            <span>{{ store.currentTheme === 'dark' ? '深色' : '淺色' }}</span>
          </button>

          <button
            type="button"
            title="重置預設範例資料"
            class="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-slate-200 hover:bg-slate-700 hover:text-white"
            @click="store.resetDemoData()"
          >
            <RotateCcw class="h-3.5 w-3.5" />
            <span class="hidden sm:inline">重置資料</span>
          </button>

          <button
            v-if="!store.isRoleBarCollapsed"
            type="button"
            class="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-100 transition hover:bg-slate-700"
            @click="store.toggleRoleBarCollapsed()"
          >
            <ChevronUp class="h-3.5 w-3.5 text-indigo-300" />
            <span>收合切換列</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 第二層：品牌標題列與當前角色權限說明（收合角色列時一併更精簡） -->
    <div
      v-if="!store.isRoleBarCollapsed"
      class="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-4 py-2.5"
    >
      <div class="flex items-center gap-3">
        <div
          class="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-xs font-bold text-white shadow-sm md:hidden"
        >
          智
        </div>
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-base">
              智能佈告
            </h1>
            <span
              class="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200"
            >
              {{ store.currentUser.roleLabel }}
            </span>
          </div>
          <p class="hidden text-xs text-slate-500 dark:text-slate-300 sm:block">
            {{ store.currentPermission.description }}
          </p>
        </div>
      </div>

      <div class="text-right text-[11px] text-slate-500 dark:text-slate-300">
        登入身分：<strong class="text-slate-900 dark:text-slate-50">{{ store.currentUser.name }}</strong>（{{ store.currentUser.department }}）
      </div>
    </div>
  </header>
</template>
