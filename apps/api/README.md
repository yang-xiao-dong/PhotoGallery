# 照片接口服务

## 索引

- [系统结构](../../docs/architecture/README.md)
- [项目文档](../../docs/README.md)
- [数据库与迁移](../../docs/database/README.md)

## 概述

接口服务使用 Fastify 在不同监听端口提供公开只读接口与私有管理接口，并负责图片验证、衍生图生成、文件清单和通过版本化迁移维护的 SQLite 索引。
