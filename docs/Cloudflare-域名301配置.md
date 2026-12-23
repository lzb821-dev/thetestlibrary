# Cloudflare 域名 301 规范化配置

## 现状与问题

2026-12-23 实测，以下四种组合全部返回 **200**，互不跳转：

| 请求 | 当前状态 | 目标状态 |
|---|---|---|
| `https://thetestlibrary.app/...` | 200（规范） | 200（不动） |
| `https://www.thetestlibrary.app/...` | 200 ❌ | **301 → 非 www** |
| `http://thetestlibrary.app/...` | 200 ❌ | **301 → https** |
| `http://www.thetestlibrary.app/...` | 200 ❌ | **301 → https + 非 www** |

后果：Google 把四种版本当成不同 URL 抓，权重分散，GSC 里持续出现「重复网页 / 自动重定向 / 已发现未索引」，第三方工具（Semrush 等）也会抓到 `www` 版本当作独立页面。仅靠 canonical 只能兜底，不能替代 301。

## 为什么不能用 `_redirects`

Cloudflare Pages 的 `_redirects` 不允许绝对 URL 作为跳转目标。之前在项目根目录加过带 `https://thetestlibrary.app` 的规则，构建直接失败：

```txt
Invalid _redirects configuration:
Line 3: Only relative URLs are allowed. [code: 100324]
```

所以必须用 Cloudflare Dashboard 的 **Redirect Rules**（或 Always Use HTTPS + Bulk Redirects）。

## 推荐做法：一条 Redirect Rule

登录 Cloudflare Dashboard → 选中 `thetestlibrary.app` → 左侧 **Rules → Redirect Rules → Create rule**。

| 字段 | 填写内容 |
|---|---|
| Rule name | `Canonical host and HTTPS` |
| Expression（表达式） | `(http.host ne "thetestlibrary.app") or (http.scheme eq "http")` |
| Action | `Redirect` |
| Status code | `301` |
| Redirect type | `Dynamic` |
| URL / Expression | `concat("https://thetestlibrary.app", http.request.uri.path)` |
| Preserve query string | **开启（必须）** |

**Query string 绝对不能丢**：所有测试页都是 `/test?id=telepathy` 这种带参数的形式，丢了 `?id=` 就会全部跳到通用 `/test`。保存后立刻按下面命令验证。

这条规则只在不规范时命中，规范地址（`https` + `thetestlibrary.app`）不命中，不会形成跳转循环。

## 最简填法：Wildcard pattern 表单

Cloudflare Single Redirects 创建规则时默认选 **Wildcard pattern**，不用写表达式，直接填：

| 字段 | 填写内容 |
|---|---|
| Rule name | `Canonical www to apex` |
| If incoming requests match… | `Wildcard pattern`（保持默认） |
| Request URL | `https://www.thetestlibrary.app/*` |
| Target URL | `https://thetestlibrary.app/${1}` |
| Status code | `301 - Permanent Redirect` |
| Preserve query string | **勾选（必须，否则 `?id=` 丢失）** |
| Place at | `First` |

`${1}` 对应 `*` 捕获的路径。**注意 Cloudflare 新版 wildcard_replace 语法要求带花括号 `${1}`，写 `$1` 会报 `Invalid replacement: Expected '{' but got '1'` 导致 Rule validation failed。**此规则只匹配 `https://www...`，所以 `http://www...` 会先经 HTTP→HTTPS 模板再到此规则，产生两跳但最终收敛；介意的话改用下面的 Custom filter expression 不分 scheme 一次到位。

## 实际采用的配置（2026-12-23 已验证前半段）

用户如果使用 Cloudflare 自带的 `Redirect from HTTP to HTTPS [Template]`（URI Full，Enabled），它已经处理 `http` → `https` 且保留 query string。实测确认：

```txt
http://thetestlibrary.app/test?id=telepathy
  → 301 https://thetestlibrary.app/test?id=telepathy   ✅
http://www.thetestlibrary.app/test?id=telepathy
  → 301 https://www.thetestlibrary.app/test?id=telepathy  ⚠️ 仍带 www
https://www.thetestlibrary.app/test?id=telepathy
  → 200  ❌ 尚未跳转
```

因此只需**再补一条**处理 `www`：

| 字段 | 填写内容 |
|---|---|
| Rule name | `Canonical www to apex` |
| Expression | `http.host eq "www.thetestlibrary.app"` |
| Action | `Redirect` / `301` / `Dynamic` |
| URL / Expression | `concat("https://thetestlibrary.app", http.request.uri.path)` |
| Preserve query string | 开启 |

并用左侧拖动把手把这条**排到 Order 1**（在 HTTP→HTTPS 模板前），避免 `http://www` 产生二次跳转。两条规则配合后的预期：

| 请求 | 命中规则 | 结果 |
|---|---|---|
| `http://www.thetestlibrary.app/...` | `Canonical www to apex` | 301 → `https://thetestlibrary.app/...` |
| `http://thetestlibrary.app/...` | HTTP→HTTPS 模板 | 301 → `https://thetestlibrary.app/...` |
| `https://www.thetestlibrary.app/...` | `Canonical www to apex` | 301 → `https://thetestlibrary.app/...` |
| `https://thetestlibrary.app/...` | 无 | 200 |

## 备选做法：两步分开配

如果 Dynamic 表达式不好填，可以拆开：

1. **SSL/TLS → Edge Certificates → Always Use HTTPS = On**（处理 `http` → `https`，自动保留路径和参数）
2. **Rules → Redirect Rules → Create rule**：
   - Expression: `http.host eq "www.thetestlibrary.app"`
   - Action: `Redirect` / `301` / `Dynamic`
   - URL: `concat("https://thetestlibrary.app", http.request.uri.path)`，Preserve query string 开启

## 验证结果（2026-12-23 已通过）

线上已部署两条规则（Order 1 `Redirect from HTTP to HTTPS [Template]`、Order 2 `Canonical www to apex`，均 Enabled）。实测：

```txt
http://thetestlibrary.app/test?id=telepathy     → 301 https://thetestlibrary.app/test?id=telepathy
http://www.thetestlibrary.app/test?id=telepathy → 301 https://www.thetestlibrary.app/test?id=telepathy
https://www.thetestlibrary.app/test?id=telepathy → 301 https://thetestlibrary.app/test?id=telepathy
https://thetestlibrary.app/test?id=telepathy    → 200
```

- `curl -L` 跟随：`http://www...` → `https://thetestlibrary.app/test?id=telepathy`（2 跳，参数完整）；`https://www...` → 规范地址（1 跳）
- `http://www` 之所以两跳，是因为 wildcard 规则写死了 `https://www...`，不命中 `http://www`；介意的话改用 Custom filter expression `http.host eq "www.thetestlibrary.app"`，可不分 scheme 一次到位，但目前两跳对收录无影响
- 线上 sitemap 56 条、canonical 抽样均为 `https://thetestlibrary.app/...` 规范地址，未受影响

## 配置后验证（必做）

```bash
for u in \
  "https://www.thetestlibrary.app/test?id=telepathy" \
  "http://thetestlibrary.app/" \
  "http://www.thetestlibrary.app/about" \
  "https://thetestlibrary.app/test?id=telepathy"; do
  printf "%-58s " "$u"
  curl -s -o /dev/null -w "code=%{http_code} location=%{redirect_url}\n" "$u"
done
```

期望结果：前三条返回 `code=301`，`location` 均为 `https://thetestlibrary.app/...` 且保留 `?id=telepathy`；第四条返回 `code=200`、无跳转。

## 配完在 GSC 里跟进

1. GSC →「设置 → 域名属性」确认 `http` 和 `www` 都归在同一个属性下（或分别添加）
2. 「索引 → 网页」里对仍显示旧版本的 URL 点「请求编入索引」
3. 重新提交 `https://thetestlibrary.app/sitemap.xml`
4. 2–4 周后看「重复网页」「自动重定向」是否收敛

## 相关记录

- 2026-12-03 索引问题修复：统一了 sitemap / canonical / og:url 到无 `.html` 的 `https://thetestlibrary.app`，但当时留了 Redirect Rules 未做
- 2026-12-23 GSC 数据：`http://thetestlibrary.app/` 仍有 39 展示，Semrush 抓到的仍是 `www` 版本，说明域名变体仍在被索引
