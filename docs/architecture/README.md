# 系统结构

## 索引

- [公开展示端](../../apps/gallery/README.md)
- [私有管理端](../../apps/admin/README.md)
- [接口服务](../../apps/api/README.md)
- [共享契约](../../packages/contracts/README.md)
- [数据库与迁移](../database/README.md)
- [生产部署](../deployment/README.md)
- [返回项目文档索引](../README.md)

## 概述

系统由独立部署的公开展示端、私有管理端和接口服务组成，并通过共享契约统一照片、Tag、上传批次与发布响应的数据边界，SQLite 结构由版本化迁移维护。
