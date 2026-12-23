# GSC 重新抓取操作记录（2026-12-09）

## 背景

12-09 当天完成两类站点改动，都需要 Google 重新抓取才能在搜索结果里体现：

1. `commit c075153`：4 个高展示零点击页的 title / meta 优化
   - `test.html` 静态兜底标题从 "The Test — The Test Library" 改为 "Real-Life Relationship Tests: Say the Line, Watch the Reaction | The Test Library"
   - `data.js` 给 bird-theory / orange-peel / rage-bait 加了 `seoTitle` / `seoDescription`，`app.js` 运行时覆盖 title / description / og / twitter
   - `about.html` 标题改为 "About The Test Library — Who We Are & How We Write Tests"
2. `commit f0c9a72`：2 个 telepathy 变体页上线（此前从未被抓取）
   - `couple-telepathy-challenge.html`（玩法规则，约 1070 词）
   - `telepathy-questions.html`（35 道分类题库，约 840 词）

## 操作清单

入口：GSC 左侧「网址检查」→ 粘贴完整 URL → 回车 → 点「请求编入索引」（Request Indexing）。

| # | URL | 类型 | 目的 | 状态 |
|---|---|---|---|---|
| 1 | `https://thetestlibrary.app/test?id=bird-theory` | 标题改动 | 让新 SEO 标题生效 | ☐ |
| 2 | `https://thetestlibrary.app/test?id=orange-peel` | 标题改动 | 让新 SEO 标题生效 | ☐ |
| 3 | `https://thetestlibrary.app/test?id=rage-bait` | 标题改动 | 让新 SEO 标题生效 | ☐ |
| 4 | `https://thetestlibrary.app/about` | 标题改动 | 让新标题覆盖品牌信息词 | ☐ |
| 5 | `https://thetestlibrary.app/couple-telepathy-challenge` | 新页 | 首次抓取入库 | ☐ |
| 6 | `https://thetestlibrary.app/telepathy-questions` | 新页 | 首次抓取入库 | ☐ |

`?id=` 参数要原样保留。这些页的 canonical 已指向各自带参数的地址，不会被合并到 `/test`。

## 预期时间线

- 提交后 Google 排队抓取，通常几天到两周
- 新标题显示、CTR 反映到 GSC 报告还要再等 1–3 周
- 同一 URL 短期内重复提交不会加速，不要天天点

## 本周同步记录的决策

### 12-01 展示峰值来源：品牌词曝光，不做承接页

- 用户补导 12-01 单日 7 份 CSV（目录名带 `(1)`，过滤器确认 2026-12-01）。图表 544 展示 / 1 点击 / CTR 0.18% / 排名 8.8。
- 查询表可见 439 展示中品牌词 34 条占 389（88.6%），`test library` 单条 201 展示且是当天唯一 1 次点击；非品牌 20 条仅 50 展示、零点击。与图表差的 105 展示是 GSC 低量查询匿名化。
- 网页表：首页独占 404 / 544 展示（74%），唯一点击也落在首页；主题词当天反而低于平均（`telepathy test` 仅 11 展示）。
- 判断：首页已在承接、品牌变体说明搜的人在找别家产品、峰值一次性（12-05/06 已掉到 60/30）。真问题是首页 CTR 0.25%，属文案问题而非缺页。

### 首页标题和描述：本周不改，等下周数据

- 上周刚改了 4 个页面，现在改首页会混淆归因，一次只动一个变量。
- 首页 88% 展示是品牌词误匹配，改文案天花板很低；当前标题 "Real-life tests, real reactions" 本身不算弱。
- 那四页是主题词流量，改标题有用；首页是品牌词流量，改标题救不了。

### 是否加新内容：不加，先让已有内容跑出数据

- 131 个查询里 92 个排前 10 却只有 4 个产生点击，瓶颈是点击转化不是内容量。
- 新站权重未起，批量加页大概率又是「已抓取未索引」。
- 真正缺的是曝光和真实外链，telepathy 页 CTR 8.24% 已证明内容对路。

## 下周观察清单

导一次 GSC 数据（建议覆盖 12-10 之后完整一周），逐项对比：

1. 6 个 URL 的索引状态：是否从「已发现未索引」变为「已编入索引」
2. 4 个改动页的搜索结果标题是否已更新
3. bird-theory / orange-peel / rage-bait / about 的 CTR 是否从 0 上升
4. `couple-telepathy-challenge` / `telepathy-questions` 是否拿到展示，对应查询词排名
5. 主题词展示占比是否上升、首页品牌词占比是否下降
6. 移动端（327 展示 0 点击）与美国（118 展示、排名 10.78、0 点击）是否改善

若四项标题改动生效且 CTR 上升，说明「结果承诺式标题」对主题词有效，可把同样写法用于首页和其他页面；若标题一直不更新，说明 Google 稳定抓静态 HTML，需评估预渲染方案。

## 2026-12-23 追加：软 404 与已抓取未索引

- GSC 报告「软 404」（首次 12/8）与「已抓取 - 尚未编入索引」（1 页，示例 `https://thetestlibrary.app/test.html`，上次抓取 11/26）。
- 根因：`/test` 无 `?id=` 时返回 200 + "Test not found."，而 sitemap 里提交了 `/test`。已把 `renderTest()` 的无参数分支改成真实测试目录页（8 个测试卡片 + duo/aura 入口 + 独立 title/description/canonical），线上已生效（commit dfd0fc1）。
- 追加两个 URL 到重新抓取清单：
  - `https://thetestlibrary.app/test` → 请求编入索引 + 验证修正情况
  - `https://thetestlibrary.app/test.html` → 请求编入索引（让 Google 重新抓旧 URL，看到 307 → `/test` → 目录页）
- 同时请从「软 404」导出具体 URL 明细，确认是否只有 `/test` 这一组变体；若有其他 URL 需另行排查。
- 配套完成：Cloudflare Redirect Rules 已配齐 www → 非 www 301（详见 `Cloudflare-域名301配置.md`），四种域名组合均收敛到 `https://thetestlibrary.app`。

### 2026-12-23 执行确认（用户手工完成）

用户已在 GSC 手工完成三项操作：
1. 「软 404」导出具体 URL 明细并核对（确认是否只有 `/test` 及其变体，无其他受影响路径）
2. 对 `https://thetestlibrary.app/test` 与 `https://thetestlibrary.app/test.html` 点「请求编入索引」
3. 对「软 404」和「已抓取 - 尚未编入索引」点「验证修正情况」

同时前 6 个 URL 的重新抓取、sitemap 重新提交、旧 `www`/`http` 版本 URL 请求编入索引也已执行。**本轮改动到此冻结，不再改站点文件，等 2–4 周后复查。**

#### 复查时间与口径（2027-01-06 ～ 2027-01-20）

届时导出一次 12-24 之后完整两周的 GSC 数据（7 份 CSV，含「过滤器」「图表」「网页」「查询数」），对照本文件逐项核查：

| 检查项 | 改善信号 | 未改善时的判断 |
|---|---|---|
| 软 404 / 已抓取未索引 | 两项归零，`/test` 目录页被索引 | 若仍有 URL，按导出明细逐条排查 |
| 重复网页 / 自动重定向 | 数量明显下降，`www`/`http`/`.html` 变体收敛 | 检查 301 规则是否仍生效 |
| 4 个改标题页 | 搜索结果标题更新、CTR 从 0 上升 | 若标题未更新，考虑静态预渲染；若标题更新但 CTR 仍 0，回退标题 |
| 2 个 telepathy 新页 | 有稳定展示与点击，且不蚕食 `/test?id=telepathy` | 若主测试页流量仍被抢，继续收紧新页 CTA |
| 整体展示 / CTR | 日均展示止跌回升（对照 12-09～12-22 的 71/天、0.61%） | 仍以品牌词为主则继续不做承接页 |

复查前不要修改 title/meta、不要新增页面，避免污染归因。如期间 GSC 出现新的严重问题或流量异常，可提前单独处理。
