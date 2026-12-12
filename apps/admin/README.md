# 私有照片管理端

## 索引

- [系统结构](../../docs/architecture/README.md)
- [项目文档](../../docs/README.md)

## 概述

私有管理端使用 React 与 Vite 提供批量照片入库、标签编辑、历史草稿发布和主题文章管理。所有缩略图均通过私有接口 `VITE_ADMIN_API_URL`（本地默认 `http://127.0.0.1:4101`，反向代理可设为 `/api`）加载，已发布文章的查看链接使用 `VITE_GALLERY_APP_URL`。
