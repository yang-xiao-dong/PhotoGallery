# 公开照片展示端

## 索引

- [系统结构](../../docs/architecture/README.md)
- [项目文档](../../docs/README.md)

## 概述

公开展示端使用 Next.js 按单个 Tag 展示照片，并提供主题文章列表、图文详情和大图查看器。语言路径为 `/zh`、`/en` 和 `/de`，原来的根路径及 `/articles/:id` 会转到中文页面。Tag 和文章内容保留原文。

`GALLERY_API_URL` 是服务端读取公开接口的基址，默认 `http://127.0.0.1:4100`。浏览器默认从本站 `/media/` 读取展示图；使用 Caddy 时可将 `GALLERY_API_PUBLIC_URL` 指向公开接口的外部基址（含 `/api` 前缀）。两者都不能指向私有接口。
