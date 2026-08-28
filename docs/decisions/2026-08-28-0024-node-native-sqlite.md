# 0024：Node 原生 SQLite 驱动

## 索引

- [返回关键决策索引](README.md)

## 概述

接口服务使用 Node.js 内置的 `node:sqlite` 访问 SQLite 文件，避免引入需要本机 C++ 编译环境的原生数据库驱动。
