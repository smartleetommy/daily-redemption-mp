# 每日救赎 (Daily Redemption)

一款基于 Vue3 + uni-app 开发的每日打卡小程序，支持多平台发布（微信小程序、H5、App 等）。

## 技术栈

- **框架**: Vue 3.4 + TypeScript
- **跨端方案**: uni-app (DCloud)
- **构建工具**: Vite 5.2
- **状态管理**: Pinia
- **主题**: 深色模式 (#0f0f1a)

## 功能特性

- 首页展示打卡列表
- 新增打卡功能
- 深色主题 UI
- 多平台适配

## 目录结构

```
├── src/
│   ├── pages/          # 页面目录
│   │   ├── index/      # 首页
│   │   └── add/        # 新增打卡页
│   ├── store/          # 状态管理
│   │   ├── checkin.ts  # 打卡 store
│   │   └── theme.ts    # 主题 store
│   ├── static/         # 静态资源
│   ├── App.vue         # 根组件
│   ├── main.ts         # 入口文件
│   ├── manifest.json   # 应用配置
│   └── pages.json      # 页面路由配置
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 开发指南

### 安装依赖

```bash
npm install
```

### 运行项目

```bash
# H5 开发
npm run dev:h5

# 微信小程序开发
npm run dev:mp-weixin

# 其他平台
npm run dev:mp-alipay    # 支付宝小程序
npm run dev:mp-baidu     # 百度小程序
npm run dev:mp-toutiao   # 头条小程序
```

### 构建项目

```bash
# H5 构建
npm run build:h5

# 微信小程序构建
npm run build:mp-weixin
```

## 类型检查

```bash
npm run type-check
```

## 注意事项

- 首次运行请先安装依赖
- 不同小程序平台可能需要各自配置 AppID

## License

MIT
