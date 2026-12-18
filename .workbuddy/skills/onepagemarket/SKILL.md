---
name: onepagemarket
description: OPM 產線（@onepagemarket 美股數據卡）。觸發詞「生成OPM格式」「OPM 格式」「OPM-Breaking」「Breaking 形式」。涵蓋 The Close / On Deck / Winners & Losers / Week Ahead 四張定時卡、Who Owns X 股權卡、個股財報卡、OPM-Breaking 即時突發卡。含數據源硬規則、排版旋鈕、踩坑清單、GitHub Actions 雲端運維。改產線或跑產線前必讀。
---

# OPM 產線操作手冊（@onepagemarket）

本檔案是全產線經驗的固化版。**跑產線或改產線前先通讀；🔴 條目為阿澤欽定紅線，不可違反。**

## 1. 產線總覽

- 倉庫即產線：`scripts/` 是全部邏輯，`data/` 是數據快取，`out/` 是成品，`docs/` 是 GitHub Pages 畫廊。
- 四張定時卡（GitHub Actions `.github/workflows/daily.yml` 雲端定時，以 ET 為基準，每條註冊 DST/非 DST 兩個 UTC cron + 時區守衛）：
  - **On Deck** ET 08:30 週一~五（盤前）
  - **The Close** ET 16:15 週一~五（收盤復盤）
  - **Winners & Losers** 週五 ET 16:30
  - **Week Ahead** 週一 ET 07:00
- 專題卡（不定時，手動觸發）：`scripts/build_ownership.js` + `data/ownership-*.json`（Who Owns X 股權卡）；`scripts/build_earnings.js` + `data/earnings-*.json`（個股財報卡）。
  - 財報卡資料欄位：`kpi.revenue/eps`（actual_disp、est_disp、surprise、prior、yoy）、`quarters`＋`gross_margin`＋`op_margin`＋`ocf`（五季序列，non-GAAP 口徑）、`mix`（2–5 段，配 `mix_colors`）、`outlook.items`、`layout.marginMax/marginStep`、`notes`（中文口徑，不上卡）。
  - 🔴 **寬橫向 wordmark 用 `logo_square: true`**（2026-11-13 Cisco 卡建立）：思科這種「橋＋CISCO」字標塞進 44px 圓徽章會被切掉兩端字，設此開關改畫方形圓角白底徽章、contain 全圖（`data/logos.json` 的圖需先裁成內容居中的 64×64 方圖）。圓徽章是預設，別亂開。
  - 🔴 **公司 logo 不加邊框（2026-11-13 阿澤欽定，往後所有財報卡）**：右上角公司 logo（圓徽章與方形徽章皆同）去掉外圈描邊／邊框線，直接與 OPM 標識並列即可；當日已出的 CSCO／AMAT 卡不回改。
- 畫廊：`build_gallery.py` 把 out/*.png 生成 docs/img + index.html，Pages 線上預覽。

## 2. 命令速查

```bash
# 排版迭代預覽（1.8 秒出圖、不聯網、不 push、寫 out/_preview/）
bash scripts/preview.sh ondeck|winners|earnings|weekahead|close

# 全產線（fetch → render → gallery → notify → post_x）
bash scripts/publish.sh ondeck|theclose|winners|weekahead

# 股權卡
NODE_PATH=./node_modules node scripts/build_ownership.js   # 數據在 data/ownership-<ticker>.json

# 手動觸發雲端跑（token 從 git credential fill 取）
gh workflow run daily.yml -f kind=ondeck    # 或 API POST .../workflows/daily.yml/dispatches
```

環境依賴：Node（`@resvg/resvg-js`，先 `npm install`）；Python 僅標準庫；字體 MiSans 已子集化內建於 `assets/fonts/`（渲染查找 assets/fonts 優先、~/Library/Fonts 兜底）。

## 3. 🔴 數據源硬規則

- **🔴 全產線禁用東方財富**（2026-10-26 欽定）。根因：東財接口在 GitHub runner 上連續回空（runner IP 被擋），造成連續缺卡。所有數據一律走 Yahoo / Nasdaq 官方 / CNBC。
- **🔴 指數數據全源失敗 → 中止出圖並說明原因，絕不自算/估算**。`sp500_capweighted`（市值加權自算）已棄用：自算 +0.50% vs 官方 +0.28%，偏差過大。fetch_indexes 遇任一指數所有線路皆失敗即 SystemExit FATAL，publish.sh `set -e` 會擋住後續產圖與發帖。
- 指數降級鏈：Yahoo chart → Yahoo spark（5 日序列取最後兩天算日漲跌）→ CNBC restQuote（SPX/IXIC/RUT 齊全）→ Nasdaq 官方（僅 COMP）。每檔指數附 src 欄位。
  - ⚠️ CNBC `.RUT` 的 `previous_day_closing` 是壞值（==last），一律由 last+pct 反推前收。
  - Stooq 已上 JS PoW 驗證，headless 不可用，**棄用**。
- 交易日判定：Yahoo 日 K（SPY→^GSPC）。
- 成交量榜：Yahoo screener POST（cookie+crumb；NMS/NYQ/ASE 三大交易所＋市值>$2B，按成交量取 100 檔再按官方價×量重排 Top 20，與真實成交額偏差 <1%）。
- 財報：Nasdaq 官方 calendar（時間欄位是 **ET** 非 GMT）。
- 經濟事件：**ForexFactory 周曆為主源**（`nfs.faireconomy.media/ff_calendar_thisweek.json`，`date` 就是 ET 日曆日，自帶 High/Medium/Low 影響度；按 MAJOR 關鍵詞＋影響度評分排序，官員講話/例行拍賣降權）。Nasdaq `calendar/economicevents` 僅作兜底，且**必須查 D+1**——2026-11-16 實測該接口整日錯位（date=11-17 桶裝的是 11-16 全天；非農 12-04 週五的數據出現在 12-05 週六桶裡），直接查當天會導致「每週一經濟欄永遠空白」＋週五真數據永遠查不到。取不到即 FATAL（`--strict-econ`），絕不把 0 條空日曆寫進 pages.json。
- 寬度：S&P 500 官方成分股（GitHub datasets/s-and-p-500-companies，快取 7 天）＋ Yahoo v7 批量報價（fc.yahoo.com cookie + getcrumb，150/批）。

### Yahoo 踩坑（遇錯先對照）
1. **按 UA 指紋限流 429**——帶 Chrome/124 的長 UA 會被拉黑；短 UA `Mozilla/5.0 (…` AppleWebKit/537.36 正常。遇 429 先換 UA。
2. screener **POST 必須帶 cookie**（-b jar），缺 cookie 必報 Invalid Crumb。
3. fc.yahoo.com 偶發不下發 cookie：須校驗 jar 有 A1/A3 才取 crumb；Invalid Crumb 要整套（cookie+crumb）重取重試。
4. 全域節流 MIN_INTERVAL 0.6s＋指數退避（5→10→20→30s）已在 fetch_close.py，勿移除。

## 4. 🔴 交付約定

- **🔴 只增不改（2026-11-12 阿澤欽定）：兩台電腦各自往畫廊加圖，不需要同步，只管添加圖片，彼此不要覆蓋。** 已固化進 `scripts/push_local.py`：① 禁推 `docs/`（FATAL）——索引只由 CI 增量加圖（見 §10），本機 docs 是部分鏡像；② 累積檔（`out/gen-times.json`、`out/git-times.json`、`data/logos.json`）推送前自動拉遠端 dict-union；③ 其餘檔案若覆蓋遠端已有內容會逐項印 `⚠ 覆蓋遠端已有檔`——正常加圖應為 0 條。
- **🔴🔴 OPM 卡全英文（2026-11-12 阿澤欽定）**：卡片上不出現任何中文；來源文章是中文也要翻譯成英文，金額一律 $B 口徑（$30B、$6.7B），不用「億」。依據 workspace 根目錄 `X起號方案-美股英文版-20261020.md`／`X起號方案-美股數據號-20261020.md`：定位 Objective US market data、語言全英文、@onepagemarket、No takes. No picks.。給阿澤的回覆仍用中文，發帖文案英文。
- **🔴 每輪交付必須同時給出：① 成品圖（present_files）② 完整發帖文案**（post_x.py「將發帖：」全文；模板：`The Close: {指數}. Most traded: {前三}. Breadth {n}% advancers. 🧵`）。**🔴 2026-11-20 阿澤欽定：發帖一律阿澤自己發，Agent 只貼文案本身，不要再寫「未發帖，供手動發」或任何發帖狀態說明，也不代為發帖。**
- 🔴 **發帖文案規則（2026-11-14 阿澤欽定，取代舊「只寫數字與事實」鐵律）**：**一般用疑問句開頭、要簡短、要有活人感、不要說教**。疑問句如 `Who's got $132B lying around?`；簡短＝別把卡上數字全抄一遍，挑 2–4 個最有意思的；活人感＝口語、具體、可用縮寫，像人在講不是新聞稿；不說教＝不寫「所以」、不下結論、不給建議、不講大道理。**結尾一律不加 `One page ↓`（2026-11-18 阿澤欽定）**。硬約束不變：全英文、$B 口徑、只寫事實與數字、單句 ≤90 字元、全文 ≤280 字元。**舊卡文案不回改，新卡一律照此。**
- 檔名：`the-close-YYYYMMDD.png`（用 session 交易日命名）；四頁用 `PAGES_STAMP`＝數據交易日。
- X 發帖：OAuth1.0a 適合 CI（不過期）；OAuth2 PKCE 的 refresh token 會輪換，勿用於定時任務。X API 2026-02 起 pay-per-use（發帖 $0.015/則）。
- 推送通知：scripts/notify.py（wecom / wecom-app / telegram / bark / none 可插拔，配置 scripts/.env.notify），產圖後先 notify（失敗不阻斷）再 post_x。

## 5. 排版系統與旋鈕

- **🔴🔴🔴 最重要排版總綱：不要擁擠、不要大段空白、上下間距一致（2026-12-16 阿澤欽定，優先級最高）**：阿澤原話「請記住最重要的一個規則：不要擁擠，不要大段空白，上下間距一致」。做任何卡先自檢這三條：① 文字/模組留足呼吸空間不擠；② 內容鋪滿可用高度、底部側邊不留大空白——空間多就主動放大模組／字級／間距，而不是留白（阿澤反覆說「下面空那麼多，為什麼模組不能大一點」）；③ 相鄰模組／行組的垂直間距用統一 `step`/`gap` 常量驅動、均勻相等，增刪模組後重新算等差。與本節其他版面規則衝突時以本條為準。
  - **🔴🔴 「間距一致」的精確含義 = 分組（格式塔接近性，2026-12-16 阿澤欽定）**：阿澤原話「我不在意1-2個像素的差異，我要求的是目視的情況下，模組之間的間距應該相等，模組內部的間距應該小於模組之間的間距」。即「一致」指**同一層級內一致**，不同層級必須有意義地分級：**模組內部間隙小且相等、模組之間間隙大且相等**。禁止把全部間距做成同一個值（曾誤做成 49/49/49 抹掉分組被連續追罵）。落在多行列表卡：每一行 = 一個模組（如 label+big+sub），行內 `gIn` 小、行間 `gOut` 大（`gOut > gIn`），且各行 `gIn` 彼此相等、各行 `gOut` 彼此相等；行距 = 行內墨跡高和 + 2×gIn + gOut。頭部色塊、標題組各自是單一模組，內部保持等距即可。
  - **🔴 別用字體 em box / getbbox 算視覺間隙（2026-12-16 血淚教訓）**：em box 含 ascender/descender 空白，「算出來相等」但墨跡看起來不一致。正解：① Resvg 渲染 1x PNG；② Python 逐行掃深色像素（`min(rgb)<thr`）找真實「墨跡行帶」y 頂底、合併間隙≤5px 的相鄰帶；③ 用實測墨跡高反推 baseline = 墨跡頂 + asc；④ 渲染後再掃描驗證，收斂到 ±2px 即可（阿澤不在意 1-2px）。Dip-debate 實測墨跡高：label17/big53/sub21、asc label16/big51/sub17、wordmark28(44高圖留白8)/name34(asc32)/badge實心52；最終 `gIn=22`、`gOut=51`、`pointStep=186`。工具範例見 `build_dip_debate.js`。
- **🔴 配色（2026-11-12 阿澤欽定，取樣自三張富途參考圖）**：綠往藍偏 `#00A98C`（teal，不用純綠）、紅往橙偏 `#F1541E`／`#D1400F`（不用正紅／暗酒紅）、黃用亮金亮橙 `#FFB01C`／`#FF8A1E`（**不要土黃 #DC8A05**）。亮色做面積，文字另用同色系深版 `ink` 保對比；亮金底上的字用深色不用白字。範本：`data/eisman-ai-boom.json` 的 color／ink／tint 三欄。
- 渲染路線：SVG → @resvg/resvg-js → PNG 1080×1350（正方形規則見下）。font-family "MiSans" + font-weight 匹配。
- 共用版式：scaffold（大標 80 + 副標 26 + 琥珀規則線 + 右上手柄 pill + 正中水印）＋footer。
  - 手柄 pill：`#FAEEDA` 底／`#854F0B` 字／32px／圓角 12，頁腳重複第二次。
  - 🔴 **全產線禁用斜紋水印（2026-11-13 阿澤欽定）**：所有 OPM 卡一律不渲染 `@onepagemarket` 斜紋（原 rotate -24° / 132px bold）。20 支 build 腳本與 `lib/ownership_card.js` 的 watermark opacity 已統一設為 0，`CFG.watermark` 保留但**禁止啟用**；新增卡片不得再加入水印代碼。右上角 `brandMark` 品牌標識與頁腳 handle 不受影響，照常保留。
  - 🔴 **右上角品牌標識統一用 OPM 字標圖片（2026-11-14 阿澤欽定）**：所有新卡右上角不再畫 `@onepagemarket` 手柄 pill（`#FAEEDA` 底／`#854F0B` 字），改用 `assets/opm-logo.png`（藍紫漸變 OPM 字標、透明 PNG，由 `scripts/prepare_opm_logo.py` 從阿澤提供的原圖裁切去白＋4x 放大）。以 base64 data URI 載入（resvg 不認 file://），高度約 56px、寬按圖檔比例、右緣對齊 `W-M`；頁尾右下 `@onepagemarket` handle 依統一頁尾保留。舊卡不回改。
  - 視覺四級重量 80/60/28/24px；「平淡」的唯一成因是所有元素同尺寸同粗細。
- **🔴 左右安全邊距 50px（2026-11-26 阿澤欽定）：寬度 1080px 的卡，左右兩邊各空 50px（M=50）——標題、主圖、網格、軸標籤全部收進邊距內，不做全出血；舊卡不回改。**
- 關鍵旋鈕位置（build_pages.js）：CFG.colors 15/19 行、watermark 23/22、fitTitle 標題上限 90 行、scaffold 副標 91、手柄 pill 92-94、橘條 95、finish 頁腳 99-102、tickerRow 字寬係數 0.68（61-70）、各頁函數 buildOnDeck 117 / buildWinners 172 / buildEarningsWeek 203 / buildWeekAhead 244。
- **正方形切換門檻**：On Deck `rawBottom <= 1000` → H=1080；The Close `(1080-146-NATURAL_BASE)/3 >= 48`（gSquare>=48）→ H=1080，否則 1350。其餘頁開頭重置 H=CFG.H。
- **🔴 Week Ahead 版式硬約束**：右側 TX=M+558~570、ticker 起點 TX+46，可用寬 382px——單行最多 4 個 ticker，不放 5 個。
- tickerRow 字寬係數 0.60→0.68 的教訓：GOOG/GOOGL/LLY 會重疊，勿改回 0.60。
- logo：FMP image-stock 為主源（RGBA 透明），Wikimedia 官方 SVG 為備源（Clearbit 已失效、CMC 擋爬）。logoAt() 圓形裁切＋`stroke #D6DAE1 1.2-1.5` 外框；缺 logo 畫灰底圓＋首字母。統一 96×96、6% 留白，快取 assets/logos/＋data/logos.json（base64 data URI；**resvg 不認 file:// href，必須 data URI**）。
- 預覽支援假數據：`PAGES_DATA` / `CLOSE_DATA` 環境變數換數據檔；`CLOSE_SUFFIX` 加檔名後綴。
- 每次出圖都要寫 `out/gen-times.json`（{檔名: epoch}）——增量模式只用它給**新卡**標真實出圖時刻；舊卡時間一律沿用頁面上已寫好的值，不再重算（見 §10）。

## 6. Who Owns X 股權卡規則

- 數據**人工核實後寫死**在 data/ownership-<ticker>.json（13F 季度口徑，Yahoo 與 Stockrow 雙源核對），非自動抓取。All Other = 100 − topN − insiders。
- 版式：SVG 等距 3D 空心環（橢圓）＋洞內品牌 logo（金屬圓盤/3D 素材，base64 dataURI＋clipPath 橢圓）＋色帶 lerpColor（品牌色深→淺），最大塊 All Other＝品牌主色。
- **🔴 標籤必須落在與環同心等比放大的橢圓軌道上（不是正圓），pill 字號 38-44（All Other 44）**。
- **🔴 引導線零交叉**：用「起終點皆單調的單段直線族」；折線 elbow 在密集小扇區必交叉，勿加回。標籤排布必須讓「終點序列與錨點序列同向單調」，跨排 zigzag 必交叉。頂部多小扇區用「雙排弧形錯層」解。
- **🔴 3D 環錨點規則**：sin(aMid)>0（下半圓）的扇區，錨點放側壁底緣（ey+DEPTH），否則引導線穿側壁。
- 頂部標籤的線可從環「上方」飛過——線每個 x 的 y 都小於外橢圓邊緣 y 即可；錨點-標籤角度差 ≤~30° 弦線不進環。
- 繪製順序＝先畫線後畫 pill（pill 蓋線）；需要壓線層級時，被穿過的先畫。
- 同類新卡（Who Owns Apple/Tesla…）＝複製 build_ownership.js 換 JSON，畫廊分組記得註冊。

## 7. 已知問題（勿踩）

- `publish.sh --dry-run` **不可用**（參數轉傳 fetch_close.py 會報錯）；未授權時直接跑主流程，post_x 自動跳過。
- post_x.py 的 data_session() 已按 kind 路由數據檔（ondeck/weekahead→pages.json，其餘→close.json）——On Deck 盤前跑時 session 與圖片日期必須一致，勿回退舊邏輯。
- `fetch_close.py` session 日期用 **ET 時區**（勿改回 HKT，會標錯一天）。
- Nasdaq screener 只含股票（無 SPY/ETF）、BRK.B 可能缺；GOOGL/GOOG 會同時上榜（官方本就分開列）。
- 對 build 腳本做字串 patch 後**必跑一次驗證**（LOGOS 未定義事故：前一輪加的行讓後續 replace 失配）。
- shell grep 對含「·」的多位元組行匹配不可靠，用 Grep 工具複查。

## 8. GitHub Actions 雲端運維

- workflow：`.github/workflows/daily.yml`。守衛容差 ±60 分鐘（GitHub schedule 常延遲 30-50 分，低於此會被誤攔）；workflow_dispatch 直通不檢查。
- 手動補跑：`git credential fill` 取 token → POST dispatches。推送遇 non-fast-forward：`git pull --rebase` 再推。
- ⚠️ GitHub 60 天無提交會停用排程，記得留意。
- checkout 已設 `fetch-depth: 0`：去重守衛要用 `git log --grep` 查當天是否已出卡。畫廊改增量後已不需要歷史來估時間，**但這行不能拔**，拔了會重複出卡。
- Secrets 用 env: 注入再接 shell 變數（多行 secret 直接插值會斷行）。憑證檔（.env.x/.env.notify/.x_tokens.json）不入庫，.gitignore 已擋。
- 本機與雲端**不可同時 ACTIVE** 同一產線（雙發）；本機不跑定時產線，雲端 CI 只負責「被觸發後出圖」，準時觸發改由外部定時器負責（見 §11）。
- 本倉庫已設 local `git config http.proxy ""` 繞過全域代理。
- Pages 部署延遲 2-4 分鐘，驗證帶 ?v=N 防快取。
- Actions 兩條警告無害：Node 20→24 強制升級、ubuntu-latest 遷移。

## 9. 手機/跨設備

- 手機操作：WorkBuddy 小程序「本機模式」（iMac 開機時遙控本機）或「雲端模式」（沙箱 clone 本公開倉庫跑，冷啟動幾分鐘，發帖授權不在沙箱，產出＝成品圖+文案手動發）。
- 家用電腦：資料庫下載源碼包（或 git clone）→ npm install → 即可按本手冊跑產線。
- 🔴 **改了產線腳本後，家用電腦不會自動變**：CI 那條路（加圖 → `gallery-sync`）用的是倉庫 main 上的腳本，家用電腦什麼都不用做就生效；但家用電腦**本機直接跑** `publish_special_card.sh`／`build_gallery.py` 時，用的是它自己那份副本，必須在那台機器上 `git pull`（或重新下載源碼包）才會換成新版。本機 `MEMORY.md`、工作日誌、使用者級 skill **都不隨 git 同步**，規則只能寫進本檔。
- 定時卡由外部常在线定時器觸發（見 §11）；GitHub Actions 負責出圖，任何設備關機都不影響出圖這一段。

## 10. 🔴 畫廊「只加新圖」增量規則（2026-11-12 阿澤欽定，跨設備同步源）

- **口令**：阿澤說「上传画廊」＝直接跑 `bash scripts/publish_special_card.sh`（零參數），不問、不填、不調研。腳本自動選圖、帶 caption/data/build、查組名、兩段提交、代理推送、驗收；不發帖。
- 🔴🔴 **上畫廊授權範圍（2026-11-20 阿澤重申，取代 11-18「財報／個股專題卡都直接傳」舊規）**：
  1. **git 定時任務**（On Deck／The Close／Winners／Week Ahead，CI 自動）照舊自動上，不用管。
  2. **財報卡**（`build_earnings.js`／`data/earnings-*.json`，如 `earnings-tcehy-20261119.png`）做完並驗收 → **直接跑零參數上傳，不等口令**，跑完回報成品圖＋文案（不發帖）。
  3. **其餘一律**（`build_ownership.js` 股權卡、13F 持倉卡、Breaking、其它所有專題卡）做完**只交付圖＋文案，等阿澤明確確認或「上传画廊」口令才上傳，嚴禁自行上**。起因：11-20 Druckenmiller 13F 卡自行連傳兩張，阿澤收緊授權。本檔隨 git 分發到兩台電腦。
- **`scripts/build_gallery.py` 預設是增量**：
  ① 以磁碟上現有的 `docs/index.html` 為基底；② 找出「在 `out/*.png` 但頁面還沒引用」的圖，按 `(post, 日期)` 分組；③ 只把這些新組做成 section 插到 `<main>` 最前面，且為**展開**（`class="sec"` + `src`）；④ 其餘 section **逐字保留**——時間戳、展開/折疊、`src`/`data-src`、文案一律不動，展開組數自然 +1；⑤ 新卡時間用 `out/gen-times.json` 的真實出圖時刻，沒有就用當下北京時間，**不再翻 git 歷史估時間**；⑥ 沒有新卡就印「保持不變」並直接結束，**連 index.html 都不寫**（CI 不會空轉提交）。
- **安全閥**：日期比頁面現況早 3 天以上、又不在頁面上的「孤立圖」會被略過並印警告，避免 `reply-waiting` 這類刻意不收錄的舊卡、或 rebase 遺失的歷史卡被當新卡頂到最前；要強制收錄補卡，加 `--include <檔名>.png`。
- `--full` 才回到舊的整份重寫（改模板、需要重排時才用）。`--exclude <kind>` 照舊擋半成品；`reply-waiting` 已列為預設不收錄。
- **`publish_special_card.sh` 第 5 步**已改成：rebase 後只在「本次新卡不在索引裡」時才補跑畫廊，不再無條件重跑（舊版會把歷史卡誤判成新卡）。
- **🔴 衝突一律以 git 遠端為準（2026-11-13 阿澤欽定）**：上傳腳本 rebase 用 `-X ours`（rebase 語境裡 ours＝origin/main），任何衝突都取雲端版本；本次改動若因此整個變空會自動 skip，新卡再由重建索引步驟以純新增方式插回雲端最新頁面。舊版 `-X theirs` 會取「我這邊的舊頁」，2026-11-13 曾因此把雲端已上線的 3 張卡擠出畫廊（雲端 sync 隨後補回，才出現「重複上傳」的假象）。丢卡的根因＝本地頁面過時＋衝突選錯邊，兩者都已封死。
- **🔴 不要再做的事**：不要為了解時間／排序去補 `out/gen-times.json`、不要重推 `docs/index.html` 去改舊卡時間戳、不要動別台電腦的 WIP。發現排序或時間異常先問阿澤，並用並排對比圖＋白話說明，不要用 commit 代號問他做決定。
- **跨設備**：本檔與 `scripts/`、`.github/workflows/` 都在 git 裡，`git pull` 即載入；本機記憶檔不同步。CI 路徑自動生效，本機腳本路徑需手動 pull（見 §9）。
- **跨設備狀態日誌 `SYNC-LOG.md`（2026-11-18 阿澤欽定「信息共享」）**：上傳腳本開跑會自動 fetch 並列印另一台電腦最近的上傳記錄（末 4 行）；每次執行（成功或失敗）自動在 `SYNC-LOG.md` 加一行（時間／電腦 hostname／✅❌／卡片／備註），並隨本次第一段提交同步上雲。🔴 兩台電腦排查上傳問題一律先看這個檔（本機最新看 `git show origin/main:SYNC-LOG.md`），**不許問阿澤要報錯**。自己機器的失敗也會記在本機 `SYNC-LOG.md`，下次任何一台成功上傳即帶上雲。
- **積分節流（2026-11-18 阿澤欽定）**：上傳＝只跑腳本**一次**。成功 → 回報成品圖＋文案即收工；**失敗 → 原樣回報腳本輸出＋本機 `SYNC-LOG.md` 已記錄，然後停下**。不自行調研、不迭代修復、不跑第二次；修產線是產線的事，不是每次上傳都重查一遍。上傳全程腳本自理（選圖、提交、rebase、驗收），Agent 不插手中間步驟。

## 11. 🔴 觸發架構：外部 dispatch 為主、schedule 為兜底（2026-11-13 阿澤欽定「治本」）

- **背景**：GitHub `schedule` 是 best-effort，高載時延遲數十分鐘～數小時，甚至直接丟單且**不留任何 run 記錄**。2026-11-09~12 GitHub 連出多起 Actions critical 事故；11/12 只剩一次遲到約 7 小時的投遞（被守衛判窗外跳過）、11/13 掛零，靠人工 `workflow_dispatch` 補圖。11/10 改版又把 On Deck 從兩條 DST cron 砍成單條整點 cron，冗餘歸零。
- **🔴 主觸發＝外部定時器打 dispatch**：`bash scripts/dispatch_card.sh <kind>`（等價於 POST `.../actions/workflows/daily.yml/dispatches`，body `{"ref":"main","inputs":{"kind":"ondeck","force":"false"}}`）。`workflow_dispatch` 不走 best-effort 佇列，11/12 兩次人工補跑都秒成。
- **外部定時器至少配主＋備兩個時間點**，重複觸發由「當日去重」擋下，一天只出一張。定時器須常在线（WorkBuddy 自動化任務 / Cloudflare Workers cron / VPS cron），不要放在會關機的機器上。
- **🔴 已落地的 WorkBuddy 雲端定時任務（2026-11-13 阿澤「全配」）**：四類卡各一條，皆 `sandbox_agent`（沙盒雲端、常在线），打 `dispatch(kind=..., force=false)`。🔴 這些任務**不在 git 裡**，改定時＝改 WorkBuddy 自動化任務，改完必須同步更新本表；本表是跨設備查詢的唯一依據。

| 卡片 | 任務 ID | cron | 時區 | 觸發點 |
|---|---|---|---|---|
| On Deck | 15650083 | `0 7,25,45 19 * * 1-5` | Asia/Shanghai | 工作日北京 19:07 / 19:25 / 19:45 |
| The Close | 15650317 | `0 22,45,52 16 * * 1-5` | America/New_York | 工作日 ET 16:22 / 16:45 / 16:52（收盤後） |
| Winners | 15650319 | `0 30,45 16 * * 5` | America/New_York | 週五 ET 16:30 / 16:45 |
| Week Ahead | 15650321 | `0 0,20 7 * * 1` | America/New_York | 週一 ET 07:00 / 07:20（盤前） |

  The Close / Winners / Week Ahead 一律用 `America/New_York`，夏令時由調度器自動換算；🔴 不要改寫成固定 UTC 或北京時間，否則 EST/EDT 切換會提前／延後一小時，出成半成品卡。
- **🔴 令牌到期日 `2027-02-08 07:34 UTC`**：到期前必須換新細粒度 PAT 並更新四條任務的 prompt，否則會重演「靜默不出圖」。到期前一週提醒阿澤輪換。
- **token**：外部定時器用只授這個倉庫 `Actions: read+write` 的**細粒度 PAT**，放環境變數 `OPM_DISPATCH_TOKEN`（優先於 `GITHUB_TOKEN`/`GH_TOKEN`）。🔴 不要寫進腳本、不要入庫、不要印出來。GitHub App user token（`ghu_`）會過期，不適合長期排程。
- **🔴 本地 `git push`／上畫廊的寫權限 token 存放位置（2026-12-18 阿澤確認）**：真正能推送的寫權限 PAT **不在檔案系統、也不在 `git credential fill`**，而是**存放在雲端 WorkBuddy 自動化任務的 prompt 裡**——本節上表那些任務（如 `15650317` The Close／`15650319` Winners）的 prompt 中 `TOKEN=github_pat_...` 那一行（阿澤在 GitHub 网页看到的 classic token 名為 `opm push — repo, workflow`，scope `repo`+`workflow`，無到期日）。🔴 需要上傳畫廊時用 `automation_get <任務ID>` 讀出 prompt、提取 `TOKEN=` 後的 PAT 即可，**不要再向阿澤要 token**。
  - 為何全盤 grep 找不到：`ghu_`（連接器 OAuth／`git credential fill`）是 GitHub App user token，**x-oauth-scopes 為空、無寫權限**，push 必 403 `Resource not accessible by integration`；寫權限 PAT 只存在雲端自動化 prompt，不在本機任何檔案。
  - 用法：shell 內 `git remote set-url origin "https://x-access-token:${PAT}@github.com/gaintergyz-design/opm.git"` → push → 立刻 `git remote set-url origin` 改回無憑證 URL。🔴 PAT 只用在本機 shell，不寫腳本、不入庫、不印到輸出（輸出一律 `sed` 脫敏）。
- **守衛 v3**：dispatch 不看時間窗、只做當日去重；schedule 兜底仍檢查寬鬆 ET 窗口（ondeck 已放寬到 ET 19:45，遲到數小時也能補卡）；`force=true` 忽略一切守衛供人工強制補圖。去重鍵 `cards: <UTC日期> <kind>`，`fetch-depth: 0` 不能拔。
- **`daily.yml` 裡 10 條 schedule 只作兜底**，不要再把它當唯一準時來源，也不要為了「準時」頻繁改 cron——每次改都會重新註冊 schedule 並產生數小時空窗。
- 本次改動檔案：`.github/workflows/daily.yml`、`scripts/dispatch_card.sh`、本節。CI 路徑自動生效；本機腳本需 `git pull`（見 §9）。

## 12. 🔴 OPM-Breaking 即時突發卡（2026-11-19 阿澤欽定新格式）
- **觸發**：阿澤說「做 OPM-Breaking 格式」／「Breaking 形式」／「即時性消息做成 Breaking」＝做本節 1080×1080 突發卡，不是上面任何一種日卡/財報卡。
- **版式（照阿澤上傳的 Breaking.png 參考圖钦定）**：
  1. 最底層＝一張**事件主體的新聞背景圖**（深色 3D 質感最佳）。
  2. 上面蓋**一層 60% 不透明黑幕**（`fill=#000 opacity=0.6`）。
  3. 上方 **BREAKING:** 色條——**背景條顏色跟隨事件主體**：英偉達＝綠 `#329528`、特斯拉＝紅（在 data json 的 `accent` 指定，勿寫死）。色條位置 x=81,y=192,h=195，白字 ~88px。
  4. 色條下跟**一個簡短的大白標題**（~82px、能自動折行、左緣 x≈88），下面可加一行低調 source。
  5. **右上角 OPM logo**：`assets/breaking/opm-logo-full.png`（阿澤提供的藍紫漸變 880×400 原圖），高 ~62px。勿用舊的 opm_logo.png。
- **素材**：底圖放 `assets/breaking/<subject>-breaking-bg.png`。🔴 **AI 生成圖必須先裁掉右下角「AI生成 / WORKBUDDY」浮水印才可用**（用左側同高度暗背景條帶覆蓋）；非法／浮水印圖不上卡。
- **產線**：`scripts/build_breaking.js` + `data/breaking-<subject>-<stamp>.json`（欄位：`bg`/`brand_logo`/`accent`/`headline`/`kicker`/`source_note`）。
  ```bash
  NODE_PATH=./node_modules node scripts/build_breaking.js                     # 預設 data/breaking-nvda-moody.json
  BREAKING_DATA=breaking-tsla-xxx.json NODE_PATH=./node_modules node scripts/build_breaking.js
  ```
- 🔴 **卡片全英文**、PNG、1080×1080；Built with SVG→resvg，和 OPM 其他卡同一套字體/渲染。avatar 主體 logo 由底圖自帶，不另加圓徽。
- 首張示範：`out/breaking-nvda-moody-20261119.png`（穆迪下調 NVDA 評級展望；標題照阿澤參考圖原文 "Moody's downgrades Nvidia's rating outlook"）。
