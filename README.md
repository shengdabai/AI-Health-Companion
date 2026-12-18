# AI 健康顾问

一个本地健康教育与记录原型。无需模型密钥即可浏览固定健康资料、估算热量和营养素、查看运动计划并试用计时器。它不是医疗服务，不提供诊断，也不能替代专业建议。

## 本地试用

使用 Node.js `^22.12.0 || ^24.0.0 || >=26.0.0`。在仓库根目录运行：

```bash
npm ci --ignore-scripts
npm run dev
```

打开 `http://127.0.0.1:5174`。可以先在饮食页面填写虚构资料（30 岁、170 cm、65 kg，目标选「维持体重」），按页面提示查看估算结果，或在问答页查看注明来源模式的离线固定资料。固定资料不是模型实时生成的答复。定价页仅展示界面原型，未接入收款、会员权益或每日用户额度。

## 在线问答和数据边界

- 在设置页保存的健康档案写入当前浏览器的 `localStorage`，不是账号同步。问答接口发送的是本次问题文字，不会自动附加设置页的健康档案或历史对话。试用请用虚构资料，不要在问题中输入真实病历或个人身份信息。
- 在线问答要配置独立 API。前端的 `VITE_AI_API_BASE_URL` 只放可公开的地址，不能放模型供应商密钥。未配置或不可用时，不把离线资料冒充在线回答。
- [本机服务端指南](server/README.md)说明如何启动 Node 服务和启用供应商。服务默认禁用供应商调用。接入真实供应商之前，先确认数据处理方式；公网身份认证和持久配额仍需另行实现。请求与响应字段见 [API 合同](docs/AI_API_CONTRACT.md)。

按服务端指南启动本机服务后，在仓库根目录用以下命令启动前端：

```bash
VITE_AI_API_BASE_URL='http://127.0.0.1:8787' npm run dev
```

只启动默认服务不会启用模型；供应商仍须按服务端指南配置。

## 目录结构

| 路径 | 用途 |
| --- | --- |
| [`src/`](src/) | React + TypeScript + Vite 前端（`pages/`、`components/`、`services/`、`types/`、`lib/`、`__tests__/`） |
| [`server/`](server/) | 独立安装与验证的本机 Node BFF 服务端（[`server/README.md`](server/README.md)、`src/`、`test/`） |
| [`docs/`](docs/) | API 合同与产品/技术文档（[`AI_API_CONTRACT.md`](docs/AI_API_CONTRACT.md) 等） |
| [`Dockerfile`](Dockerfile)、[`docker-compose.yml`](docker-compose.yml)、[`docker/nginx.conf`](docker/nginx.conf) | 静态前端容器构建与 Nginx 配置 |
| [`.env.example`](.env.example) | 前端公开环境变量示例 |
| [`.github/workflows/ci.yml`](.github/workflows/ci.yml) | CI 检查（TypeScript 类型检查、ESLint、Vitest 覆盖率测试与构建） |

## 维护与验证

`src/` 是 React、TypeScript 与 Vite 前端，使用 Tailwind CSS；`server/` 是独立安装和验证的 Node 服务。前端检查在根目录执行：

```bash
npm run check     # TypeScript 类型检查 (tsc -b --noEmit)
npm run lint      # ESLint
npm test          # Vitest 单元测试
npm run build     # 生产构建 (tsc -b && vite build)
npm run preview   # 本地预览构建产物
```

`server/` 服务端检查与测试可在 `server/` 目录独立运行：

```bash
cd server
npm ci --ignore-scripts
npm run check
npm test
```

也可用 `docker compose up -d` 启动静态前端，再打开 `http://localhost:3000`。该镜像不包含模型服务。如需连接已启动的本机 API，请先按服务端指南允许 `http://localhost:3000`，再在仓库根目录运行：

```bash
docker compose build --build-arg VITE_AI_API_BASE_URL=http://127.0.0.1:8787
docker compose up -d
```

API 地址由浏览器访问，须从浏览器所在的机器可达。只在容器启动时设置变量不会改变已构建的静态文件。

如果这个项目对你有帮助，欢迎[赞助支持](https://github.com/sponsors/shengdabai)。

## 许可

本项目采用 [MIT License](LICENSE) 开源许可。
