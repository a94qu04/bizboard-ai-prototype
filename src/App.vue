<script setup lang="ts">
import AdminWorkspace from '@/components/admin/AdminWorkspace.vue'
import AiCopilotDrawer from '@/components/ai/AiCopilotDrawer.vue'
import CrmWorkspace from '@/components/crm/CrmWorkspace.vue'
import TopRoleBar from '@/components/layout/TopRoleBar.vue'
import VaultWatermark from '@/components/layout/VaultWatermark.vue'
import WorkspaceNav from '@/components/layout/WorkspaceNav.vue'
import ProductsWorkspace from '@/components/products/ProductsWorkspace.vue'
import RadarWorkspace from '@/components/radar/RadarWorkspace.vue'
import TasksWorkspace from '@/components/tasks/TasksWorkspace.vue'
import { useBizBoardStore } from '@/stores/useBizBoardStore'

const store = useBizBoardStore()
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
    <!-- 防拍機密浮水印（僅 GM / PM / 採購啟用） -->
    <VaultWatermark />

    <!-- 頂部職級切換器與深淺色主題開關 -->
    <TopRoleBar />

    <!-- 主體區：電腦版左側固定導航 + 右側工作區；手機版底部固定導航 -->
    <div class="mx-auto flex min-h-[calc(100vh-96px)] max-w-[1440px]">
      <WorkspaceNav />

      <main class="relative z-10 min-w-0 flex-1 px-3 py-5 pb-24 sm:px-5 md:py-6 md:pb-12">
        <RadarWorkspace v-if="store.activeTab === 'radar'" />
        <ProductsWorkspace v-else-if="store.activeTab === 'products'" />
        <TasksWorkspace v-else-if="store.activeTab === 'tasks'" />
        <CrmWorkspace v-else-if="store.activeTab === 'crm'" />
        <AdminWorkspace
          v-else-if="store.activeTab === 'admin' && store.currentPermission.canManageAdminRules"
        />
      </main>
    </div>

    <!-- 全站右下角懸浮 AI 智慧對話框 -->
    <AiCopilotDrawer />

    <!-- 全域輕量提示 Toast -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="store.toastMessage"
        class="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xl ring-1 ring-slate-700 md:bottom-6"
      >
        {{ store.toastMessage }}
      </div>
    </Transition>
  </div>
</template>
