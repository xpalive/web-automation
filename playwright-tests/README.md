# Playwright 测试目录

本目录存放本项目的网页自动化测试脚本（基于 Playwright + Node.js）。

## 📁 目录结构

```
playwright-tests/
├── tests/                  # 测试脚本
│   ├── basic/
│   │   └── demo.js                 # 基础示例：打开百度 + 截图
│   └── login/
│       ├── 01-page-check.js        # 仅检查登录页元素，不实际登录
│       ├── 02-direct-login.js      # 直接登录（未处理验证码，会失败）
│       ├── 03-ocr-login.js         # OCR 识别验证码（实测识别率 ~0%）
│       ├── 04-save-auth.js         # 人工登录后保存登录态（有头）
│       └── 05-use-auth.js          # 复用登录态做无头测试 ⭐推荐
├── output/                 # 测试运行产物（不进 git）
│   ├── screenshots/                # 截图
│   └── captchas/                   # OCR 测试时的验证码原图与预处理图
├── auth/                   # 登录态存档（不进 git）
│   └── auth.json                   # 由 04 生成，被 05 读取（含 cookies）
└── README.md
```

OCR 用的训练数据 `eng.traineddata` 放在项目根的 `.cache/tessdata/` 目录下，
不进 git，由 Tesseract.js 运行时自动管理。

## 🚀 快速开始

所有命令都在 **项目根目录** `D:\xp\gaokao` 下运行：

```powershell
# 基础示例（首次运行，验证 Playwright 是否正常）
node playwright-tests/tests/basic/demo.js

# 检查登录页元素
node playwright-tests/tests/login/01-page-check.js

# 人工登录并保存登录态（弹出浏览器，需手动输入验证码）
node playwright-tests/tests/login/04-save-auth.js

# 复用登录态做无头测试（推荐工作流：04 跑一次，之后一直用 05）
node playwright-tests/tests/login/05-use-auth.js
```

## 📦 依赖说明

| 包 | 用途 |
|----|------|
| `playwright` | 浏览器自动化核心 |
| `tesseract.js` | OCR 文字识别（仅 03 用到） |
| `sharp` | 图像预处理（仅 03 用到） |

依赖在 `D:\xp\gaokao\package.json` 中统一管理。

## 💡 关于登录验证码

由于目标系统启用了图形验证码，且 Tesseract OCR 对该验证码识别率为 0%，
**推荐使用 04 + 05 工作流**：

1. 第一次：用 `04-save-auth.js` 弹出浏览器，人工输入验证码登录，保存登录态。
2. 后续测试：用 `05-use-auth.js` 加载登录态，全程无头。
3. 登录态过期后，重跑一次 04 即可。

## ⚠️ 安全提示

- `auth/auth.json` 包含登录凭证（cookies/token），**严禁提交到 git**。
- 已在项目根目录的 `.gitignore` 中排除。
