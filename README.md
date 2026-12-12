# PhotoGallery

## 索引

- [架构说明](docs/architecture/README.md)
- [关键决策](docs/decisions/README.md)
- [数据库与迁移](docs/database/README.md)
- [容器部署](docs/deployment/README.md)
- [协作约定](AGENTS.md)
- [公开展示页](apps/gallery/README.md)
- [私有后台](apps/admin/README.md)
- [接口服务](apps/api/README.md)

## 概述

一个可自托管的照片展示站：公开端按 Tag 浏览照片与主题文章，私有后台可管理照片、标签、草稿和文章中的有序照片引用。

## 启动

需要 Node.js 22.13 或更高版本，以及 pnpm 11。

安装依赖：

```powershell
pnpm install
```

在三个终端窗口分别启动服务：

```powershell
pnpm --filter @photo-gallery/api dev
```

```powershell
pnpm --filter gallery dev
```

```powershell
pnpm --filter admin dev
```

打开以下地址：

| 用途 | 地址 |
| --- | --- |
| 公开照片墙 | http://localhost:3000 |
| 私有管理后台 | http://localhost:5173 |
| 公开图片接口 | http://127.0.0.1:4100 |
| 私有管理接口 | http://127.0.0.1:4101 |

管理接口默认只监听本机，不能直接从外网访问；部署前请先完成私有网络和认证方案。

## 使用

1. 在私有后台选择照片，预览并按需旋转，为整批照片添加 Tag。
2. 先保存为草稿，确认后发布；发布后的照片会出现在公开照片墙。
3. 在后台“历史照片”中可单张替换标签，或多选照片批量追加标签。
4. 在“主题文章”中新建文章，从已发布照片中选择配图，调整顺序、标题和说明后发布。
5. 公开端支持中文、英语、德语，按 Tag 浏览照片或阅读文章；桌面可切换漫游、画廊和瀑布，手机可左右滑动浏览大图。

## 目录

| 位置 | 用途 |
| --- | --- |
| `apps/gallery` | Next.js 公开展示页 |
| `apps/admin` | React/Vite 私有管理后台 |
| `apps/api` | Fastify 接口、图片处理与 SQLite 索引 |
| `packages/contracts` | 前后端共享数据类型 |
| `docs` | 架构说明与关键决策 |
| `validation-input` | 本地验证照片，不提交 |

## 数据流

`后台上传 → 原图文件 → 生成缩略/中图/大图 → SQLite 索引与照片清单 → 发布 → 公开端按 Tag 读取展示图`

原图不由公开接口提供；公开端只读取展示衍生图。Tag 变更会同步更新 SQLite 索引与照片清单。

## 验证

```powershell
pnpm typecheck
pnpm --filter @photo-gallery/api test
pnpm build
```

## 数据与提交

上传后的原图、展示衍生图和 SQLite 索引默认保存在 `apps/api/data`，不会提交到 Git；用于本地验证的照片放在 `validation-input`，同样不会提交。提交前遵循 [协作约定](AGENTS.md)。
