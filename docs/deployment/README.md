# 生产部署

## 索引

- [系统结构](../architecture/README.md)
- [关键决策](../decisions/README.md)
- [返回项目文档索引](../README.md)

## 概述

生产环境以 Docker Compose 运行 Gallery、API 与 Caddy；Caddy 是唯一暴露公网端口的服务，自动维护 TLS 证书，公开端经 `/api` 使用只读接口，后台域名仅接受明确允许的来源 IP。

## 首次部署（阿里云 ECS）

1. 创建 Ubuntu LTS ECS，安全组仅放行 TCP `22`、`80`、`443` 和 UDP `443`；SSH 使用密钥登录，并在验证后关闭密码登录。
2. 在阿里云 DNS 为 `GALLERY_DOMAIN` 和 `ADMIN_DOMAIN` 建立 A（以及需要时 AAAA）记录，均指向 ECS 公网 IP。DNS 生效且 80/443 可达后，Caddy 才能签发证书。
3. 安装 Docker Engine 与 Compose plugin，克隆本仓库到服务器，例如 `/srv/photo-gallery/app`；不要把照片数据放入 Git 工作目录。
4. 创建持久化目录并限制权限：`sudo install -d -m 750 /srv/photo-gallery/data /srv/photo-gallery/backups`。
5. 从模板创建实际环境文件：`cp .env.production.example .env.production`，填写真实域名、证书通知邮箱、后台允许 IP/CIDR 与绝对数据目录。该文件已被 Git 忽略，不能提交。
6. 先执行迁移，再构建并启动：

```bash
docker compose --env-file .env.production build
docker compose --env-file .env.production run --rm api node dist/validation/run-migrations.js
docker compose --env-file .env.production up -d
docker compose --env-file .env.production ps
```

首次启动后，访问公开域名；后台仅能从 `ADMIN_ALLOWED_IPS` 中的地址访问。Caddy 会将 HTTP 跳转到 HTTPS，并自动续期证书。

## 路由与边界

| 域名与路径 | 目标 | 可访问者 |
| --- | --- | --- |
| `https://GALLERY_DOMAIN/` | Next.js Gallery | 公开 |
| `https://GALLERY_DOMAIN/api/*` | API 公开只读接口 | 公开 |
| `https://ADMIN_DOMAIN/` | Vite 构建后的后台 | `ADMIN_ALLOWED_IPS` |
| `https://ADMIN_DOMAIN/api/*` | API 管理接口 | `ADMIN_ALLOWED_IPS` |

API 容器只使用 Docker 内部网络的 `expose`，没有主机端口映射。公开 API 不提供原图；数据目录通过宿主机挂载持久保存。

## 更新、备份与恢复

更新前必须备份数据；迁移记录遵循[版本化数据库迁移决策](../decisions/2026-08-29-0032-versioned-database-migrations.md)。推荐顺序是：

```bash
docker compose --env-file .env.production exec api node dist/validation/backup-data.js
git pull
docker compose --env-file .env.production build
docker compose --env-file .env.production run --rm api node dist/validation/run-migrations.js
docker compose --env-file .env.production up -d
```

确认 `docker compose --env-file .env.production ps` 中 API 健康后，再验证公开站和后台。若迁移或验证失败，停止更新并从备份恢复数据，而非运行破坏性反向迁移。
