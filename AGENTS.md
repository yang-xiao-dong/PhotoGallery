# PhotoGallery 协作指南

## 索引

- [架构说明](docs/architecture/README.md)
- [关键决策](docs/decisions/README.md)
- [公开展示页](apps/gallery/README.md)
- [私有后台](apps/admin/README.md)
- [接口服务](apps/api/README.md)

## 概述

这是一个自托管照片展示站：公开端只展示衍生图，私有后台管理上传、发布与标签，SQLite 仅保存可由照片清单重建的索引。

## 工作约定

- 先讨论关键决策，再新增一条日期化的一句话决策记录并更新索引；随后最小验证、组件化实现，Git 提交只在用户明确发起时执行。
- 每个展示单元保持独立组件；共享的前后端数据形状放在 `packages/contracts`。
- 文档遵循“索引 + 概述”，避免在 README 复制决策全文。
- 提交前按影响范围运行 `pnpm typecheck`、相关测试与 `pnpm build`。

## 数据与安全

- 不提交 `apps/api/data`、`validation-input` 中的照片、SQLite 文件或衍生图；不要删除或覆盖用户照片。
- 原图只保存在文件系统；公开接口只能返回展示衍生图，不能泄露原图路径或管理信息。
- 管理端默认只监听私有网络边界；新增管理接口必须保持该边界并校验输入。

## 目录边界

- `apps/gallery`：Next.js 公开展示页；先阅读其局部 `AGENTS.md`。
- `apps/admin`：React/Vite 私有管理后台。
- `apps/api`：Fastify、Sharp 与 SQLite 的照片处理服务。
- `docs/decisions`：不可省略的关键决策记录。
