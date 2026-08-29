# 0033：Caddy 容器化部署

## 索引

- [返回关键决策索引](README.md)

## 概述

生产环境使用 Docker Compose 运行公开展示端、接口服务与 Caddy，Caddy 自动管理 HTTPS、将公开 API 收敛至展示域名 `/api`，并仅向白名单 IP 或私有网络开放独立后台域名。
