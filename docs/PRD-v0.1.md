# Contributor Network — PRD v0.1

> 状态：工作草案  
> 目标：固定第一版的产品边界与关键判断；它不是完整需求列表。

## 1. 产品命题

Contributor Network 是一个由个人 Agent 驱动的人脉知识网络。

每位正式成员（Contributor）用自己的 Codex / Claude 管理长期 Context 和私人关系；经过本人确认的原始逐字稿进入中央知识资产库，由 Knowledge Base Agent 持续整理。网络中的发现、联系与介绍都由 Agent 通过受控接口完成，而非由人直接浏览或下载全量人脉数据。

产品不试图生产一个“唯一正确的人物画像”。它保存不同人、不同场景中的观察拼图，并让每位 Contributor 管理自己的关系初印象与对外披露。

## 2. 核心原则

1. **Contributor 是网络的主体。** 只有 Contributor 拥有独立的 Agent 接口和网络访问权。
2. **逐字稿是可追溯的资产。** 中央库保存经 Contributor 确认上传的原始材料；所有抽取内容都应能追溯到来源和时间。
3. **关系默认属于 Contributor 的私人图。** 被记录的人不必知道自己已被记录；是否邀请由 Contributor 决定。
4. **资料是多视角拼图，不是冲突裁判。** 本人自述、他人观察、活动记录可以并存；除技术性质量问题外，不将不同视角自动标记为“冲突”。
5. **最小披露。** 任一 Agent 只获得完成当前任务所需的内容；默认拒绝、按类型放行。
6. **图谱是投影，不是权限入口。** 人脉图展示关系与内容形状；详情必须经本地 Agent 和对接层访问。
7. **付费针对行动，不针对普通搜索。** 匿名发现 / 匹配可免费；兴趣询问、调动对方 Agent、正式介绍和联系方式交换可以收费。

## 3. 角色与状态

| 角色 | 含义 | 主要权限 |
|---|---|---|
| Contributor | 仓库的正式成员，有自己的 Agent 与私人关系图 | 上传材料、管理关系、发起网络请求、邀请、独立访问网络 |
| Sourcer | 某 Contributor 见过或 coffee chat 过、被记录在其私人关系图中的人 | 默认无账号、无感知、无访问权 |
| Reviewer | 接受 Contributor 邀请后的 Sourcer | 通过自己的 Codex 查看并补充与自己有关的允许内容；可成为介绍入口；不浏览其他 Contributor |
| Contributor Candidate | 正在通过建立新的有效 Reviewer 关系升级的 Reviewer | 仅拥有升级流程所需的权限 |

这些不是人的永久社会身份，而是相对于某个 Contributor 和关系分支的角色。同一个人可在不同 Contributor 的图中处于不同状态。

```text
Contributor 记录一次 conversation
    ↓
Sourcer（默认不知情）
    ↓ Contributor 自行决定是否发送邀请
Reviewer
    ↓ 邀请并成功建立新的 Reviewer 关系，完成 Skill / Agent 设置
Contributor Candidate
    ↓ 审核通过
Contributor
```

## 4. 信息与可见性

### 4.1 多视角拼图

每条内容至少包含：说法 / 观察、来源、发生时间、所属场景、可见范围、同意状态和有效性。示例：

- Contributor 在 coffee chat 后形成的初印象；
- Reviewer 对自身现状的补充；
- 逐字稿中的原话片段；
- 某次合作或活动的事实。

Reviewer 可以补充自我描述和指出事实问题，但不能直接删除 Contributor 的私人观察或查看未开放的逐字稿。系统将它们作为并列拼图保存。

### 4.2 三种投影

| 访问者 | 可见内容 |
|---|---|
| 该 Contributor | 自己关系图中的完整材料、私有观察、允许处理的逐字稿、邀请与披露设置 |
| Reviewer | 与自身有关且被开放的资料、自己的补充内容、与邀请 Contributor 的那一支关系 |
| 其他 Contributor / Agent | 匿名匹配信号、明确授权的摘要、付费内容元数据、任务状态；不直接获得完整人物资料 |

## 5. V1 用户流程

### A. 上传并形成私人关系记录

1. Contributor 将 conversation transcript 交给本地 Agent。
2. 本地 Skill 识别涉及的人物、敏感内容与上传范围，并向主人确认。
3. 原始逐字稿上传到中央 Vault，标记来源 Contributor、权限与版本。
4. Knowledge Base Agent 抽取人物、关系、事件和内容候选，更新 Contributor 的私人关系图。
5. Contributor 审阅需要人工确认的提案。

### B. 邀请与 Reviewer 审阅

1. Contributor 可选择向某个 Sourcer 发送邀请链接；系统不自动发送。
2. 对方接受后，以自己的 Codex 进入 Reviewer 模式。
3. Reviewer 查看、补充或提出修正；Contributor 决定哪些内容进入对外投影。
4. Reviewer 可为朋友发起新的 Reviewer 邀请，作为其升级 Contributor 的贡献路径。

### C. 发现与介绍

**免费 Discovery / Fit Check**

Contributor 询问“是否存在可能匹配的人”。系统返回数量、匿名信号、匹配理由和置信度，不披露姓名或联系方式。

**付费 Interest Check / Introduction**

Contributor 请求某个对象或其代表 Agent 判断是否愿意接触。对方 Agent 经权限检查后，通过 Codex 或受限邮件请求主人确认；双方同意后才披露更具体背景、联系方式或安排介绍。

### D. 本地维护

Contributor 的本地主机可定期扫描近期 Memory，提出“兴趣已过期”“新增关系”“需要确认”的维护建议。只有经主人确认的更新才推送到中央库。

## 6. V1 范围

### Demo implementation note

本仓库的 v0.1 是一个**本地可运行的可视化 Demo**：逐字稿和关系状态保留在本地 provider，图谱只读取不含原文和私有观察的安全投影。中央 Vault、Knowledge Base Agent、邮件、支付与 A2A Gateway 是保留接口，不在本次公开代码中连接真实服务。

### 必须具备

- Contributor 身份与本地 Agent / Skill 初始化；
- 原始逐字稿的确认上传、版本保存和来源追溯；
- Sourcer、Reviewer、Contributor Candidate、Contributor 的状态流转；
- Contributor 私人关系图及 Reviewer 的有限自查 / 补充；
- 匿名匹配；
- 需确认的兴趣询问 / 介绍请求；
- 任务、邀请、同意与披露的审计记录。

### 暂不做

- 直接公开的人脉目录或全量人物搜索；
- 人与人之间绕过 Agent 的直接资料访问；
- 自动代表主人向陌生人发送消息；
- 复杂动态分类体系或完整本体；
- 自动裁定“谁对谁错”的人物画像；
- 通用社交聊天产品、复杂支付分账和大规模增长机制；
- 生产级、可公开浏览完整人脉的图谱前端。v0.1 提供的是本地、受权限约束的可视化 Workspace。

## 7. 技术边界

```text
Local Codex / Claude + Contributor Skill
    → Consent Gate
    → Agent Gateway
    → Knowledge Base Agent
    → Raw Transcript Vault + Claims / Task / Consent Store
    → Permission-aware Graph Projection
```

MCP 可以连接本地 Agent 与知识库工具；跨 Contributor 的协作应由受控的 Agent Gateway / A2A 任务层定义。任何 Agent 不可直接读取整个仓库。

## 8. V1 验收场景

1. A 上传与 B 的 coffee chat 逐字稿，B 不会自动收到通知，也无法访问记录。
2. A 主动邀请 B；B 接受后只看到允许其查看的自身资料和 A-B 分支。
3. B 补充“当前关注方向”，A 的历史观察仍以私有来源存在，二者不被强行合并或裁决。
4. B 邀请 C 并完成有效关系后，可触发 B 的 Contributor 升级流程。
5. D 做免费匹配时，只获得匿名结果；D 发起兴趣询问时，B 或 C 的 Agent 必须获得主人同意后才能继续。
6. 每一条对外披露都可追溯到权限、来源和任务记录。
