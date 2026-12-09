# BizBoard AI — PROJECT_MAP（外部記憶地圖）

最後更新：2026-12-09

## 1. 專案總覽
- **技術棧**：Vue 3 + TypeScript + Vite 6 + Tailwind CSS 3（支援 `darkMode: 'class'` 深淺色主題）+ Pinia + Vitest + Lucide Icons
- **開發總綱**：[GEMINI.md](./GEMINI.md)
- **雙 Schema 模擬**：使用 LocalStorage 分鍵模擬 `public`（`bizboard_schema_public_v2`）與 `finance_vault`（`bizboard_schema_finance_vault_v2`），並嚴格實作 `ACL-Before-UI` 與 `ACL-Before-AI`。
- **個人化狀態儲存**：
  - 深淺色主題偏好：`theme_pref_${userId}`（切換角色自動載入該角色記憶）
  - 個人任務封存/刪除狀態：`bizboard_user_task_states_v1`（依 `userId` 獨立紀錄）

## 2. 目錄與核心檔案對照表

### `src/types/`（領域型別）
- `src/types/domain.ts`：全站資料模型定義（9 種職級角色、`ThemeMode`、`UserTaskStateMap`、雙 Schema 商品主檔含原廠型號/公司內型號/箱規/圖片、`PromoCampaign`、`NewProductLaunch`、`WarehouseInventory`、`StockReservation`、`CustomFieldSchema`、`TaskItem`、`CustomerAccount`、`CrmTimelineEntry` 含 `meeting` 與 `CrmMeetingMeta`、`AuditLogEntry`）。

### `src/config/`（設定與預設範例資料）
- `src/config/roles.ts`：9 種職級角色權限矩陣（`ROLE_PERMISSIONS`，含 `sales_specialist` 李美玲、`channel_sales` 陳志豪）、示範帳號（`DEMO_USERS`）與業務名單（`SALES_STAFF_LIST`）。
- `src/config/channels.ts`：預設倉庫清單與基礎通路常數。
- `src/config/seedData.ts`：開箱即用預設資料（5 項商品含完整主檔規格與近效期批號、3 位業務各自綁定負責客戶與鎖定庫存、檔期活動專案、新品上市資訊、任務簽核、4 大合作通路 CRM、稽核日誌）。

### `src/core/`（純 TypeScript 商業邏輯與計算引擎 — 零 UI 依賴）
- `src/core/aclFilter.ts`：`canAccessVault`、`canReadCustomField`、`filterVisibleFieldSchemas`、`filterProductVaultRecord`、`canViewAllChannels`、`filterAccessibleCustomers`（依職級管轄權限過濾通路清單）。
- `src/core/userTaskStateEngine.ts`：`isTaskArchivedForUser`、`isTaskDeletedForUser`、`toggleUserArchiveTask`、`softDeleteUserTask`、`restoreUserTaskState`、`getUserThemeStorageKey`。
- `src/core/pricingEngine.ts`：`calculateReversePricing`（逆推計價與紅線攔截）、`calculateNetRevenueFromPrice`（主管簽核即時實收與毛利率試算）、`calculateMarginPercent`。
- `src/core/bomInventoryEngine.ts`：`calculateProductStockSummary`、`calculateBomAvailability`。
- `src/core/imageSlicerEngine.ts`：`computeImageSlicePlan`（等比例縮放、自訂寬高切片、依 `padLastSlice` 勾選決定末張補白或維持剩餘高度輸出）。
- `src/core/excelDiffEngine.ts`：`diffPastedPriceTable`（🆕新增 / ✏️修改 / ⚪無異動 / ⚠️違規攔截）。
- `src/core/formulaEngine.ts`：`shouldShowCustomField`、`evaluateSafeFormula`。
- `src/core/aiAssistantEngine.ts`：`processAiQuery`、`getRoleQuickPrompts`。
- `src/core/__tests__/*.test.ts`：對應 8 份 Vitest 單元測試檔案（共 25 項測試）。

### `src/adapters/`（外部轉接器）
- `src/adapters/messagingAdapter.ts`：預留 Telegram / LINE / Teams 接口與 Web Share API 報價圖卡分享。

### `src/stores/`（全域狀態管理）
- `src/stores/useBizBoardStore.ts`：Pinia Store，整合雙 Schema LocalStorage 持久化、9 角色切換、個人化深淺色主題記憶（`toggleTheme` / `currentTheme`）、依角色管轄權限過濾通路（`accessibleCustomers` / `hasAllChannelsAccess`）、依使用者獨立紀錄任務封存與刪除（`userTaskStates` / `isTaskArchived` / `isTaskDeleted`）、`addCustomerChannel`、`addCustomerMeetingRecord`、商品詳細欄位持久化、首頁跳轉定位 `navigateToTask`、動態欄位 CRUD 與稽核日誌。

### `src/components/`（模組化 UI 元件，單檔皆 < 400 行）
- `src/components/layout/TopRoleBar.vue`：頂部 9 角色即時切換器、資安隔離狀態條與個人化 **`[☀️ 淺色 / 🌙 深色]`** 主題切換鈕。
- `src/components/layout/WorkspaceNav.vue`：二字精簡主導航（`雷達`/`中台`/`任務`/`客戶`/`規則`），大螢幕 `>= 768px` 固定左側邊欄、手機 `< 768px` 固定底部導航列。
- `src/components/layout/VaultWatermark.vue`：特權角色（GM / PM / 採購）防拍浮水印。
- `src/components/common/AddChannelModal.vue`：全站共用「＋ 新增合作通路 / 客戶」彈窗（已修復頂部防裁切與滑動，一般業務新增時自動綁定自己為負責業務）。
- `src/components/radar/RadarWorkspace.vue`：【雷達】頂部單排緊湊燈號膠囊列（`🔴 紅燈`｜`🟡 黃燈`｜`🟢 綠燈`｜`📊 業務報表`｜`🎯 檔期專案`｜`🚀 新品上市`）、檔期活動專案、新品上市資訊、🚦紅綠燈雷達與公司公告。
- `src/components/products/ProductsWorkspace.vue`：【中台】「客戶 / 通路：」下拉選單預設 `-------`（未選擇通路時不顯示通路價格欄）並嚴格依使用者管轄權限過濾通路清單。
- `src/components/products/ProductDetailModal.vue`：商品主檔/規格完整彈窗與「⚙️ 設定顯示欄位」持久化勾選面板（已修復頂部防裁切與滑動）。
- `src/components/products/ReversePricingModal.vue`：通路費用逆推計價試算器（依權限過濾通路、已修復頂部防裁切與滑動）。
- `src/components/products/ImageSlicerModal.vue`：長圖連續切片模擬器（已修復頂部防裁切與滑動）。
- `src/components/products/ExcelDiffModal.vue`：Excel 剪貼簿貼上智慧比對器（已修復頂部防裁切與滑動）。
- `src/components/products/QuoteAndStockModal.vue`：手機報價圖卡、正式報價單預覽、多倉鎖定與釋放庫存（已修復頂部防裁切與滑動）。
- `src/components/tasks/TasksWorkspace.vue`：【任務】個人化封存/刪除分頁、大螢幕 `>= 768px` 右側詳情與左側選中卡片同高度對齊＋一致群組底色、手機 `< 768px` 展開時原卡片收縮為 `sticky top-0` 單行標題列（`truncate`）並與下方詳情共用同群組底色，再點一次收合還原。
- `src/components/tasks/TaskDetailPanel.vue`：任務查核詳情面板（支援 `groupSurface` 與 `embedded` 群組底色模式、進貨成本 ACL 控管、申請售價、預估實收與主管核准售價調整試算）。
- `src/components/crm/CrmWorkspace.vue`：【客戶】合作通路/客戶依管轄權限過濾（主管支援依業務篩選）、手機 `< 768px` 內嵌展開對齊任務工作台樣式（置頂單行標題 + 同群組底色）。
- `src/components/crm/CustomerDetailPanel.vue`：客戶詳情面板（年度返利進度條、自助補貨微表單、新品 5 階段里程碑、互動與會議時間軸、競品破盤監控）。
- `src/components/crm/MeetingRecordModal.vue`：新增會議記錄彈窗（日期時間、地點、與會人員必填驗證；摘要、決議事項、下次跟進日期選填；已套用防裁切與滑動樣式）。
- `src/components/admin/AdminWorkspace.vue`：【規則】企業規則後台（動態新增合作通路、動態自訂欄位 CRUD、跨業務一鍵交接、稽核日誌）。
- `src/components/ai/AiCopilotDrawer.vue`：全站右下角懸浮 BizBoard AI 智慧對話框（手機版自動避開底部導航列）。

## 3. 驗證與部署
- 單元測試：`npm run test`
- 型別檢查與建置：`npm run build`
- 啟動開發預覽：`npm run dev`
- GitHub Pages 自動部署：`.github/workflows/deploy-pages.yml`（搭配 `vite.config.ts` 之 `base: '/bizboard-ai-prototype/'`）
