# AgentBridge 部署指南

## 本地开发

```bash
# 启动 Server（开发模式，热重载）
pnpm dev:server

# 启动 Mobile PWA（开发模式）
pnpm dev:mobile
```

开发模式下 Mobile PWA 的 API 请求会自动代理到 `localhost:3100`（见 `vite.config.ts`）。

---

## TCE k8s 部署

### 1. 构建 Docker 镜像

```bash
cd packages/server
docker build -t agentbridge-server:latest -f Dockerfile ../..
```

> 注意：Dockerfile 的 context 是项目根目录（`../..`），因为需要访问 `packages/core`。

### 2. 环境变量

| 变量 | 必需 | 默认值 | 说明 |
|:---|:---|:---|:---|
| `PORT` | ❌ | `3100` | 服务端口 |
| `HOST` | ❌ | `0.0.0.0` | 监听地址 |
| `VAPID_PUBLIC_KEY` | ✅ | 无 | Web Push 公钥 |
| `VAPID_PRIVATE_KEY` | ✅ | 无 | Web Push 私钥 |
| `VAPID_EMAIL` | ❌ | `admin@agentbridge.dev` | VAPID 联系邮箱 |
| `JWT_SECRET` | ⚠️ | 开发默认值 | 生产环境必须更改 |

### 3. 生成 VAPID 密钥

```bash
npx web-push generate-vapid-keys
```

### 4. k8s 资源示例

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: agentbridge-server
spec:
  replicas: 1
  selector:
    matchLabels:
      app: agentbridge-server
  template:
    metadata:
      labels:
        app: agentbridge-server
    spec:
      containers:
      - name: server
        image: agentbridge-server:latest
        ports:
        - containerPort: 3100
        env:
        - name: VAPID_PUBLIC_KEY
          valueFrom:
            secretKeyRef:
              name: agentbridge-secrets
              key: vapid-public-key
        - name: VAPID_PRIVATE_KEY
          valueFrom:
            secretKeyRef:
              name: agentbridge-secrets
              key: vapid-private-key
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: agentbridge-secrets
              key: jwt-secret
        resources:
          requests:
            memory: "128Mi"
            cpu: "100m"
          limits:
            memory: "256Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /api/health
            port: 3100
          initialDelaySeconds: 5
          periodSeconds: 30
        readinessProbe:
          httpGet:
            path: /api/health
            port: 3100
          initialDelaySeconds: 3
          periodSeconds: 10
---
apiVersion: v1
kind: Service
metadata:
  name: agentbridge-server
spec:
  selector:
    app: agentbridge-server
  ports:
  - port: 80
    targetPort: 3100
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: agentbridge-ingress
  annotations:
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
spec:
  rules:
  - host: agentbridge.internal.company.com  # 内网域名
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: agentbridge-server
            port:
              number: 80
  - host: agentbridge.company.com           # 公网域名
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: agentbridge-server
            port:
              number: 80
  tls:
  - hosts:
    - agentbridge.company.com
    secretName: agentbridge-tls
```

### 5. PWA 静态资源

PWA 构建产物在 `packages/mobile/dist/`。可以：

- **方案 A**：Server 直接提供静态资源（在 Server 中添加静态文件中间件）
- **方案 B**：部署到 CDN 或单独的 nginx 容器
- **方案 C**：放入同一 Docker 镜像（推荐 MVP 阶段）

---

## 注意事项

### MVP 限制

- **内存存储**：Server 重启后数据丢失。生产环境需接入 Redis。
- **单副本**：当前不支持多副本部署（内存状态不共享）。
- **无 HTTPS**：Server 自身不提供 TLS，依赖 k8s Ingress 或负载均衡器。

### 安全建议

- ⚠️ 生产环境务必更改 `JWT_SECRET`
- ⚠️ VAPID 私钥不要提交到代码仓库
- ✅ 通过 k8s Secret 管理敏感配置
- ✅ 使用 HTTPS（Web Push 强制要求）
