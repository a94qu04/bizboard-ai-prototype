# BizBoard AI — PROJECT_MAP（外部記憶地圖）

最後更新：2026-12-07

## 1. 專案總覽
- **技術棧**：Vue 3 + TypeScript + Vite 6 + Tailwind CSS 3 + Pinia + Vitest + Lucide Icons
- **開發總綱**：[GEMINI.md](./GEMINI.md)
- **雙 Schema 模擬**：使用 LocalStorage 分鍵模擬 `public`（`bizboard_schema_public_v1`）與 `finance_vault`（`bizboard_schema_finance_vault_v1`），並嚴格實作 `ACL-Before-UI` 與 `ACL-Before-AI`。

## 2. 目錄與核心檔案對照表

### `src/types/`（領域型別）
- `src/types/domain.ts`：全站資料模型定義（7 種職級角色、雙 Schema 商品與成本、`WarehouseInventory`、`StockReservation`、`CustomFieldSchema`、`TaskItem`、`CustomerAccount`、`AuditLogEntry`、`ReversePricingInput/Result`）。

### `src/config/`（設定與預設範例資料）
- `src/config/roles.ts`：7 種職級角色權限矩陣（`ROLE_PERMISSIONS`）與示範帳號（`DEMO_USERS`）。
- `src/config/channels.ts`：各通路圖片裁切規格（Momo 1000×1000、PChome 800×800、蝦皮 1024×1024、大華超市 DM）與倉庫清單。
- `src/config/seedData.ts`：開箱即用預設資料（5 項跨類型商品含近效期葉黃素與跨供應商 BOM 禮盒、3 座倉庫、王小明鎖定庫存、公告、任務簽核、大華超市/Momo/康捷藥妝 CRM、稽核日誌、`finance_vault` 機密成本）。

### `src/core/`（純 TypeScript 商業邏輯與計算引擎 — 零 UI 依賴）
- `src/core/aclFilter.ts`：`canAccessVault`、`canReadCustomField`、`filterVisibleFieldSchemas`、`filterProductVaultRecord`（資料層權限過濾）。
- `src/core/pricingEngine.ts`：`calculateReversePricing`（通路費用逆推計價與紅線攔截）、`calculateMarginPercent`。
- `src/core/bomInventoryEngine.ts`：`calculateProductStockSummary`（多倉總現貨/業務鎖定/自由可售池）、`calculateBomAvailability`（BOM 短板最大可售組數與組合成本）。
- `src/core/imageSlicerEngine.ts`：`computeImageSlicePlan`（先等比例縮放再連續垂直切片與末張補白計算）。
- `src/core/excelDiffEngine.ts`：`diffPastedPriceTable`（TSV/CSV 貼上解析與 🆕新增 / ✏️修改 / ⚪無異動 / ⚠️違規攔截 判定）。
- `src/core/formulaEngine.ts`：`shouldShowCustomField`（條件顯示）、`evaluateSafeFormula`（無 `eval` 安全四則公式求值）。
- `src/core/aiAssistantEngine.ts`：`processAiQuery`（`ACL-Before-AI` 自然語言解析、逆推試算、鎖定庫存結構化確認卡）、`getRoleQuickPrompts`。
- `src/core/__tests__/*.test.ts`：對應 7 份 Vitest 單元測試檔案（共 19 項測試）。

### `src/adapters/`（外部轉接器）
- `src/adapters/messagingAdapter.ts`：預留 Telegram / LINE / Teams 通知接口，Phase 1 提供 Web Share API / 剪貼簿報價圖卡轉傳。

### `src/stores/`（全域狀態管理）
- `src/stores/useBizBoardStore.ts`：Pinia Store，整合雙 Schema LocalStorage 持久化、角色切換、ACL 過濾視圖 `resolvedProducts`、`radarAlerts`、調價/安全鎖簽核、多倉鎖定釋放、動態欄位建立、一鍵交接轉移與稽核日誌。

### `src/components/`（模組化 UI 元件，單檔皆 < 400 行）
- `src/components/layout/TopRoleBar.vue`：頂部 7 角色即時切換器、雙 Schema 隔離狀態條與四大核心工作區導覽。
- `src/components/layout/VaultWatermark.vue`：特權角色（GM / PM / 採購）防拍浮水印。
- `src/components/radar/RadarWorkspace.vue`：今日作戰雷達（置頂公告、🚦紅綠燈待辦雷達、週報快報）。
- `src/components/products/ProductsWorkspace.vue`：商品與通路價格中台（試算表、EAN 掃碼模擬、緊急凍結、BOM/多倉顯示、動態欄位呈現）。
- `src/components/products/ReversePricingModal.vue`：通路費用逆推計價試算器。
- `src/components/products/ImageSlicerModal.vue`：多通路長圖連續切片模擬器（2000×20000 畫布虛線預覽、ZIP 下載模擬與窗口信箱草稿）。
- `src/components/products/ExcelDiffModal.vue`：Excel 剪貼簿貼上智慧比對器。
- `src/components/products/QuoteAndStockModal.vue`：手機報價圖卡、正式報價單預覽、多倉鎖定與釋放庫存。
- `src/components/tasks/TasksWorkspace.vue`：任務簽核、業務一鍵回報、已讀追蹤、新品 5 階段里程碑與主管雙欄查核工作台。
- `src/components/crm/CrmWorkspace.vue`：客戶年度返利進度條、議價時間軸、競品破盤回報與客戶端自助補貨微表單預覽。
- `src/components/admin/AdminWorkspace.vue`：管理員動態自定義欄位中心、請假/離職一鍵交接轉移與機密查閱稽核日誌。
- `src/components/ai/AiCopilotDrawer.vue`：全站右下角懸浮 BizBoard AI 智慧對話框。

## 3. 驗證與部署
- 單元測試：`npm run test`
- 型別檢查與建置：`npm run build`
- 啟動開發預覽：`npm run dev`
- GitHub Pages 自動部署：`.github/workflows/deploy-pages.yml`（搭配 `vite.config.ts` 之 `base: '/bizboard-ai-prototype/'`）
