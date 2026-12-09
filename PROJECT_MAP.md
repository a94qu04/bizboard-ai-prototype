# BizBoard AI — PROJECT_MAP（外部記憶地圖）

最後更新：2026-12-09

## 1. 專案總覽
- **技術棧**：Vue 3 + TypeScript + Vite 6 + Tailwind CSS 3 + Pinia + Vitest + Lucide Icons
- **開發總綱**：[GEMINI.md](./GEMINI.md)
- **雙 Schema 模擬**：使用 LocalStorage 分鍵模擬 `public`（`bizboard_schema_public_v2`）與 `finance_vault`（`bizboard_schema_finance_vault_v2`），並嚴格實作 `ACL-Before-UI` 與 `ACL-Before-AI`。

## 2. 目錄與核心檔案對照表

### `src/types/`（領域型別）
- `src/types/domain.ts`：全站資料模型定義（9 種職級角色、雙 Schema 商品主檔含原廠型號/公司內型號/箱規/圖片、`PromoCampaign`、`NewProductLaunch`、`WarehouseInventory`、`StockReservation`、`CustomFieldSchema`、`TaskItem` 含編刪復原封存與實收參數、`CustomerAccount` 含通路扣點/圖片規格/新品 5 階段里程碑、`AuditLogEntry`）。

### `src/config/`（設定與預設範例資料）
- `src/config/roles.ts`：9 種職級角色權限矩陣（`ROLE_PERMISSIONS`，含 `sales_specialist` 李美玲、`channel_sales` 陳志豪）、示範帳號（`DEMO_USERS`）與業務名單（`SALES_STAFF_LIST`）。
- `src/config/channels.ts`：預設倉庫清單與基礎通路常數。
- `src/config/seedData.ts`：開箱即用預設資料（5 項商品含完整主檔規格與近效期批號、已移除匯率波動資料、3 位業務各自綁定負責客戶與鎖定庫存、檔期活動專案、新品上市資訊、任務簽核、4 大合作通路 CRM、稽核日誌）。

### `src/core/`（純 TypeScript 商業邏輯與計算引擎 — 零 UI 依賴）
- `src/core/aclFilter.ts`：`canAccessVault`、`canReadCustomField`、`filterVisibleFieldSchemas`、`filterProductVaultRecord`。
- `src/core/pricingEngine.ts`：`calculateReversePricing`（逆推計價與紅線攔截）、`calculateNetRevenueFromPrice`（主管簽核即時實收與毛利率試算）、`calculateMarginPercent`。
- `src/core/bomInventoryEngine.ts`：`calculateProductStockSummary`、`calculateBomAvailability`。
- `src/core/imageSlicerEngine.ts`：`computeImageSlicePlan`（等比例縮放、自訂寬高切片、依 `padLastSlice` 勾選決定末張補白或維持剩餘高度輸出）。
- `src/core/excelDiffEngine.ts`：`diffPastedPriceTable`（🆕新增 / ✏️修改 / ⚪無異動 / ⚠️違規攔截）。
- `src/core/formulaEngine.ts`：`shouldShowCustomField`、`evaluateSafeFormula`。
- `src/core/aiAssistantEngine.ts`：`processAiQuery`、`getRoleQuickPrompts`。
- `src/core/__tests__/*.test.ts`：對應 7 份 Vitest 單元測試檔案（共 21 項測試）。

### `src/adapters/`（外部轉接器）
- `src/adapters/messagingAdapter.ts`：預留 Telegram / LINE / Teams 接口與 Web Share API 報價圖卡分享。

### `src/stores/`（全域狀態管理）
- `src/stores/useBizBoardStore.ts`：Pinia Store，整合雙 Schema LocalStorage 持久化、9 角色切換、`addCustomerChannel` 全站動態通路同步、`productDetailVisibleFields` 持久化、首頁跳轉任務定位 `navigateToTask`、任務編刪復原封存與調價核定生效、CRM 業務進度更新、動態欄位新增/修改/刪除與稽核日誌。

### `src/components/`（模組化 UI 元件，單檔皆 < 400 行）
- `src/components/layout/TopRoleBar.vue`：頂部 9 角色即時切換器、雙 Schema 隔離狀態條與工作區導覽。
- `src/components/layout/VaultWatermark.vue`：特權角色（GM / PM / 採購）防拍浮水印。
- `src/components/common/AddChannelModal.vue`：全站共用「＋ 新增合作通路 / 客戶」彈窗（CRM 與後台共用）。
- `src/components/radar/RadarWorkspace.vue`：今日作戰雷達（已移除匯率預警；新增「🎯 檔期活動專案」與「🚀 新品上市資訊」連動跳轉模組與最後更新時間戳、🚦紅綠燈雷達、公司公告）。
- `src/components/products/ProductsWorkspace.vue`：商品與通路價格中台（頂部「客戶/通路清單」下拉選單：`------` → 所有通路 → `全部通路（All）`、點擊主檔開彈窗、通路價矩陣與逆推連動）。
- `src/components/products/ProductDetailModal.vue`：商品主檔/規格完整彈窗與「⚙️ 設定顯示欄位」持久化勾選面板。
- `src/components/products/ReversePricingModal.vue`：通路費用逆推計價試算器（支援自動帶入選定通路扣點、送簽調價單或直接套用）。
- `src/components/products/ImageSlicerModal.vue`：長圖連續切片模擬器（顯示來源原圖實際 px、支援本機上傳與自訂寬高、☑️ 末張自動補白確認勾選框）。
- `src/components/products/ExcelDiffModal.vue`：Excel 剪貼簿貼上智慧比對器。
- `src/components/products/QuoteAndStockModal.vue`：手機報價圖卡、正式報價單預覽、多倉鎖定與釋放庫存。
- `src/components/tasks/TasksWorkspace.vue`：精簡為單一「雙欄查核工作台」，支援窄螢幕 `< 768px` 卡片正下方 Inline Accordion 展開、日常待辦/已封存/回收區分頁與卡片層級編刪復原封存。
- `src/components/tasks/TaskDetailPanel.vue`：任務查核詳情面板（含進貨成本 ACL 控管、申請售價、預估實收與主管核准售價調整即時試算紅燈警告、行內編輯）。
- `src/components/crm/CrmWorkspace.vue`：合作通路與競品情報庫（含新增合作通路、開放業務直接勾選更新新品上架 5 階段里程碑、新增拜訪紀錄與合約進度）。
- `src/components/admin/AdminWorkspace.vue`：企業規則後台（動態新增合作通路、動態自訂欄位新增/修改/二次確認刪除、跨業務一鍵交接、稽核日誌）。
- `src/components/ai/AiCopilotDrawer.vue`：全站右下角懸浮 BizBoard AI 智慧對話框。

## 3. 驗證與部署
- 單元測試：`npm run test`
- 型別檢查與建置：`npm run build`
- 啟動開發預覽：`npm run dev`
- GitHub Pages 自動部署：`.github/workflows/deploy-pages.yml`（搭配 `vite.config.ts` 之 `base: '/bizboard-ai-prototype/'`）
