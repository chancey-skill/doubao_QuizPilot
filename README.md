# 出题酱 · QuizPilot

给零基础大学生用的通用刷题工具，**不限学校、不限学科**：导入任意课程的复习资料与真题即可开始复习。**分析和出题在豆包对话侧**，插件端工具只做存取、组卷、客观判分和汇总。题目只来自导入资料，不编造。

## 三层分工

| 层 | 由谁做 | 职责 |
| --- | --- | --- |
| 对话侧（大脑） | 豆包模型 | 读资料、理解分类、整理成标准题目 JSON；主观题比对打分、给解析；不懂题答疑；学校/课程匹配网站 |
| 辅助端工具 | 插件包内 client tool | 存题、读题、列概要、按考卷顺序组卷、客观题本地判分、错题本、批卷汇总 |
| 前端界面 | Widget / Page | 「导入」「做题」两栏；卡片刷题、批改、错题与没看懂标注、结果展示 |
| Agent 本机工作流 | 豆包 Agent 执行（不在插件包内） | 拉 GitHub 项目、下载真题文件、创建快捷方式、匹配网站下载文档 |

## 形态与边界

- **不上云端服务**：题库、批改、错题本打包在插件包内，端侧本地缓存（按用户 + 插件隔离）。
- 端工具只接收文本/JSON 参数，**不能接收文件二进制或本地路径**：文件先在对话侧读成文本，由模型整理成题目 JSON 再入库。
- 主观题（简答、论述、名词解释、计算）不由端工具打分；`summarize_paper` 只标记待评，分数与解析由对话侧模型给出，经 `submit_model_score` 回写并注明“AI 评定”。
- `fetch_source` 只拉网页文本；docx/pdf 二进制端侧无法解析。请求域名必须在插件后台白名单内（否则错误码 110），PC 端不支持网络请求。
- **资料来源通用**：插件不内置任何学校仓库或题库。用户给仓库 / 链接后，对话侧按 `skills/quiz-plugin/SKILL.md` 的「资料仓库取文件与匹配流程」枚举文件树、课程名硬过滤、题型与学年排序、raw 地址校验后再解析；换学校、换同学不改插件代码。
- 前端只有「导入」「做题」两个栏目；导入栏含网址/学校课程搜索入口与已导入列表，做题栏含错题、没看懂标注集合；标注题回到对话侧答疑。

## 目录结构

```
com.doubao/app/
  tools.json                      # 端工具声明
  manifest.yaml                   # 基础清单（端工具由 tools.json 生成）
  src/
    app.config.ts                 # 注册 pages / widgets / tools
    core/
      types.ts                    # 题对象模型（含 sub_kind、model_grade AI 评分）
      grader.ts                   # 客观题本地批改
      paper.ts                    # 组卷顺序 + 批卷汇总（识别已评主观题）
      summary.ts                  # 题库概要统计
      sources.ts                  # 本地站点清单 + 关键词匹配
      store.ts                    # 端侧缓存读写（含错题、不懂标注）
    tools/
      import-quiz/index.ts        # 存入模型整理好的题目 JSON
      list-quiz/index.ts          # 读取本地题库概要
      compose-paper/index.ts      # 按固定顺序组卷
      summarize-paper/index.ts    # 交卷汇总（客观判分 + 主观待评）
      match-sources/index.ts      # 本地匹配学校/课程站点条目
      fetch-source/index.ts       # 拉取网页文本（受域名白名单约束）
      submit-model-score/index.ts # 回写主观题 AI 评分
    widgets/quiz-card/index.tsx   # 结果卡片
    pages/home/index.tsx          # 页面：导入 / 做题两栏，卡片刷题、批改、没看懂、AI 评定
skills/quiz-plugin/SKILL.md        # 模型与工具的职责契约、题目字段规范
```

## 端工具

| 工具 | 入参 | 作用 |
| --- | --- | --- |
| `import_quiz` | `quiz_name?`、`quiz_json`、`text?` | 存入对话侧整理好的题目数组 JSON；不拆题 |
| `list_quiz` | `quiz_name?` | 返回本地题库概要 |
| `compose_paper` | `quiz_name`、`limit_per_type?` | 单选→多选→判断→填空→主观 排序成卷 |
| `summarize_paper` | `quiz_name`、`answers` | 客观判分，主观待评，错题并入错题本；已回写评分的主观题按已评定 |
| `match_sources` | `keyword` | 本地站点清单匹配学校/课程候选条目 |
| `fetch_source` | `url` | 拉取网页文本交回对话侧整理（域名须在白名单） |
| `submit_model_score` | `quiz_name`、`qid`、`score?`、`comment`、`passed?` | 回写主观题 AI 评分与评语 |

## 本地开发与验证

```sh
cd com.doubao/app && npm install
dbx dev --app            # Web 模拟器本地编译与预览
dbx upload               # 保存测试版到账号试用
```

离线可验证：
- `npx tsc --noEmit` 类型检查通过。
- `core/paper.ts` 组卷顺序与批卷汇总冒烟通过。

待目标宿主实测：对话内工具调用、卡片出卡、页面跳转、端侧缓存持久化。

## 给其他同学安装使用

这套工具分两种交付方式，适用场景不同：

| 方式 | 适合谁 | 前提 | 特点 |
| --- | --- | --- | --- |
| A. 提示词让豆包拉取（本机/云电脑工作流） | 自己人、当面演示、临时在某台电脑上用 | 那台电脑已装 Node.js 20+、npm，已登录豆包并对工程授权；仓库代码已推到 GitHub | 由豆包 Agent 把代码拉到本地、起本地预览、建桌面快捷方式；关掉会话或换电脑要重新拉起，不做内网穿透 |
| B. 提审上架后市场/链接安装 | 不特定同学、长期稳定使用 | 完成个人试用版上传，补审核材料后提审通过 | 对方在豆包里搜到或点链接即可安装，不依赖某台电脑上的本地进程 |

### 方式 A：提示词拉取（开发/演示链路）

把下面这段话连同仓库地址，发给对方电脑上的豆包，由豆包 Agent 执行（这些动作属于本机工作流，不写进插件包）：

> 帮我把这个开源项目从 GitHub 拉到我电脑上：`<仓库地址>`。拉好后：1）进到项目目录，按 README 安装依赖；2）按 README 的说明把「出题酱」工具跑起来；3）在我电脑桌面建一个叫「出题酱」的快捷方式，图标用项目 `com.doubao/assets/icon.ico`。完成后告诉我怎么打开使用。

Agent 收到后按这个顺序做：

1. 解析仓库地址（owner/repo/branch），`git clone --depth 1` 到本机工作目录；读 `README.md`、`LICENSE`、`skills/` 确认安装步骤。
2. 先按 `skills/quiz-plugin/SKILL.md` 的「本机预览环境自检」做环境检查：Node/npm 缺失时由 Agent 下载便携版到工程 `.runtime/`（只加当前会话 PATH，不改系统）；再进入 `com.doubao/app` 执行 `npm install`。dbx CLI 与登录授权不在自动补齐范围（见下）。
3. 用 `dbx dev` 启动本地预览，从日志取预览地址；或直接运行工程根目录的 `start-quiz.ps1` 启动器。
4. 生成桌面 `.lnk`：目标为 `powershell.exe -NoProfile -ExecutionPolicy Bypass -File "<启动器>"`，工作目录为工程根，图标指向 `com.doubao/assets/icon.ico`。
5. 打开浏览器预览；**不使用 ngrok / cloudflared / frp / localtunnel 等任何隧道或内网穿透**，本地预览只对本机当前会话有效。

前置条件与局限（务必先确认）：

- Node.js 20+ / npm：缺失时 Agent 可按 SKILL.md 下载便携版到 `.runtime/` 补齐，不写系统环境；dbx CLI 随豆包桌面端运行时，登录、扫码、上传/调试授权只能由用户本人完成，Agent 不代做。
- 仓库需公开可访问，代码已实际推到 GitHub；本地快捷方式依赖工程目录不被移动或删除，目录挪走后图标与启动路径会失效。
- 本地预览是 `127.0.0.1` 临时进程，关闭会话、重启电脑后需要重新拉起；它不是长期托管的网站。
- dbx 未安装或未登录、平台账号授权都无法由 Agent 代办，所以这条链路只适合熟人、演示和临时使用；不特定同学长期使用走方式 B。

### 方式 B：提审上架（正式分发给同学）

面向不特定用户的长期使用，走平台正式流程：

1. `dbx upload --source personal` 先把测试版保存到本人账号试用，跑通对话内调用、出卡、页面跳转、缓存持久化。
2. 准备审核材料：插件分类、512×512 图标、评测报告地址、5–10 条示例提示词、CLI 使用说明链接。
3. 按目标发布域（商店 `store` 或企业 `enterprise`）上传草稿并 `dbx audit` 提审；以云构建状态和审核回执为准。
4. 审核通过发布后，同学在豆包市场搜索安装，或通过分享链接/二维码安装，无需在各自电脑上拉代码、起本地进程。

## 许可

MIT，完全免费开源。
