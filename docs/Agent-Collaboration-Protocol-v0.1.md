# Contributor Network — Agent Collaboration Protocol v0.1

> 状态：工作草案  
> 目标：定义 Contributor Agent、中央知识库与邀请对象之间最小可运行的协作合同。

## 1. 协议目标

本协议不定义模型提示词，也不授权任何 Agent 浏览全库。它定义：谁能发什么请求、请求携带什么证据、谁有权批准、什么结果可被返回。

协议可由 CLI、MCP 工具或 A2A Gateway 承载；传输层可替换，领域规则不可绕过。

## 2. 参与方与信任边界

| 参与方 | 责任 | 不拥有的权限 |
|---|---|---|
| Contributor Local Agent | 管理主人长期 Context、处理逐字稿、执行同意确认、发起请求 | 不可直接读其他 Contributor 的私人图 |
| Contributor Skill | 规范材料格式、来源、同意与最小披露 | 不替主人做高影响同意 |
| Agent Gateway | 身份验证、任务路由、权限与收费检查、审计 | 不可将任务转换为全库读取 |
| Knowledge Base Agent | 解析已授权原始材料、维护版本与投影、返回有来源的结果 | 不可读取未上传的本地 Context；不可擅自对外披露 |
| Reviewer Agent | 让本人查看和补充其被允许的资料、发起升级路径 | 不可浏览其他 Contributor 的网络 |

## 3. 基本对象

所有对象都必须带有 `id`、`created_at`、`created_by`、`visibility` 和 `provenance`（若来自材料）。

```text
AgentIdentity       Agent 与其主人 / 角色的受控身份
Person              人物的稳定引用，不等于公开档案
RelationshipBranch  某 Contributor 管理的一支私人关系
Transcript          不可变原始逐字稿版本
Claim               一块带来源、时间和受众的拼图
Consent             针对处理、披露或行动的授权
Invitation          Sourcer → Reviewer 或 Reviewer 升级的邀请
Task                一次异步请求及其状态
Projection          面向某种受众生成的受限视图
```

## 4. 共同规则

1. **默认拒绝。** 未被显式允许的读取、披露和行动均不执行。
2. **原文与派生内容分离。** 原始逐字稿不可覆盖；Claim、关系与投影均可增补和版本化。
3. **来源优先。** Agent 回答人物相关问题时，必须返回来源类别、时间与披露级别；信息不足时应拒答或返回匿名信号。
4. **多视角并存。** 不同 Contributor 的观察和本人自述是不同拼图，不能自动覆盖彼此。
5. **身份与关系分开。** Person 是同一人的引用；Sourcer、Reviewer、Contributor 是在特定关系分支或网络权限中的角色。
6. **行动需要额外同意。** 上传同意不等于对外披露；披露同意不等于允许联系；允许联系不等于允许交换联系方式。

## 5. 可见性级别

| 级别 | 含义 |
|---|---|
| `local_private` | 仅 Contributor 本地 Agent 可读 |
| `kb_private` | 已进入中央资产库，仅允许 Knowledge Base Agent 内部处理及该 Contributor 查看 |
| `reviewer_visible` | 仅该 Reviewer 与指定 Contributor 的 Agent 可读 |
| `network_anonymous` | 可作为匿名匹配信号使用 |
| `network_approved` | 可向符合条件的 Contributor 返回已批准摘要或证据 |
| `paid_action` | 仅在完成付费 / 同意任务后可交付 |

## 6. 任务类型

### 6.1 `transcript.ingest`

由 Contributor Local Agent 发起。

```json
{
  "type": "transcript.ingest",
  "contributor_id": "ctr_...",
  "transcript": {"uri": "vault://...", "hash": "..."},
  "participants": ["person_..."],
  "processing_consent": "approved",
  "requested_visibility": "kb_private"
}
```

Gateway 必须验证上传者身份和处理同意。Knowledge Base Agent 只能在确认范围内抽取派生内容。

### 6.2 `reviewer.invite`

由管理该关系分支的 Contributor 发起；不得自动发送。

```json
{
  "type": "reviewer.invite",
  "branch_id": "branch_...",
  "person_id": "person_...",
  "inviter_contributor_id": "ctr_...",
  "delivery": "email_link",
  "scope": ["self_review", "self_description"]
}
```

接受邀请后，Person 在该分支上获得 Reviewer 权限，而非整个网络的访问权。

### 6.3 `reviewer.update_self`

由 Reviewer Agent 发起，仅提交本人自述或事实修正。不得修改或删除 Contributor 的私有观察。

```json
{
  "type": "reviewer.update_self",
  "person_id": "person_...",
  "branch_id": "branch_...",
  "claims": [{"kind": "self_description", "text": "..."}],
  "requested_visibility": "reviewer_visible"
}
```

### 6.4 `reviewer.invite_new_reviewer`

Reviewer 可发起新朋友的 Reviewer 邀请。新关系由发起 Reviewer 所在的 Contributor 分支担保并记录；该动作可构成其升级 Contributor 的资格信号。

```json
{
  "type": "reviewer.invite_new_reviewer",
  "sponsor_contributor_id": "ctr_...",
  "reviewer_id": "person_...",
  "new_person": {"contact": "..."},
  "relationship_context": "..."
}
```

### 6.5 `contributor.upgrade_request`

当 Reviewer 已完成至少一条有效 Reviewer 关系、安装 Skill 并同意 Contributor 规则后发起。中央系统可进行身份、关系有效性和反滥用检查。

### 6.6 `discovery.fit_check`

免费发现请求。结果只能是匿名统计、匹配信号、理由摘要和置信度。

```json
{
  "type": "discovery.fit_check",
  "requester_contributor_id": "ctr_...",
  "intent": "寻找对教育产品感兴趣的黑客松参与者",
  "response_policy": "anonymous_only"
}
```

### 6.7 `introduction.request`

付费行动请求。Gateway 创建异步 Task，由目标 Contributor / Reviewer 的 Agent 决定是否将询问交给主人。任何一方未同意时，不交换联系方式。

```json
{
  "type": "introduction.request",
  "requester_contributor_id": "ctr_...",
  "target_ref": "person_...",
  "purpose": "...",
  "compensation": {"type": "paid_interest_check"}
}
```

### 6.8 `maintenance.propose`

由 Contributor 本地自动化任务发现近期 Memory 变化后发起。必须进入主人确认队列，确认前不得写入中央资产库。

## 7. Task 生命周期

```text
draft
  → submitted
  → policy_checked
  → awaiting_owner
  → approved | declined | expired
  → completed | failed
```

每次状态改变均写入不可篡改审计日志，包含触发 Agent、权限依据和可披露结果。

## 8. 返回内容规则

任一任务结果应使用最小披露结构：

```json
{
  "status": "approved | declined | insufficient_context",
  "disclosure_level": "network_anonymous",
  "result": "...",
  "evidence": [{"source_kind": "transcript", "observed_at": "..."}],
  "next_action": "request_paid_interest_check | none"
}
```

以下内容永远不能因普通查询直接放行：原始逐字稿全文、Contributor 私有观察、未确认的身份信息、联系方式、他人 Agent 的完整长期 Context、未批准的付费内容。

## 9. 最小 CLI 映射

```bash
cn init
cn ingest transcript.txt
cn review
cn invite <person>
cn accept-invite <token>
cn invite-reviewer <person>
cn upgrade
cn maintain
cn query fit
cn request-introduction <person>
```

CLI 是 Contributor Agent 与协议的参考客户端；未来网页、图谱和第三方 Agent 都应调用同一套领域任务，而不能绕过 Gateway 直接读写资产库。

## 10. V1 协议验收

- Sourcer 在未被邀请时无法感知或访问 Contributor 的私人关系记录；
- Reviewer 接受邀请后，只能查看授权投影并追加自己的内容；
- Reviewer 无法直接浏览其他 Contributor；
- Reviewer 通过建立有效的新 Reviewer 关系可进入升级流程；
- 免费匹配永不返回可识别人物信息；
- 介绍任务须经过权限、付费和至少一方主人确认；
- 每项派生内容和对外结果都可追溯到来源、时间、权限与任务。
