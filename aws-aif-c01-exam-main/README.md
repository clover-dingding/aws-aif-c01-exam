# AIF-C01 AWS Certified AI Practitioner 题库

> 452 道题中英文双语在线题库，支持答题、收藏、进度追踪、键盘导航。

## ✨ 功能

- 📚 **题目展示** — 题干 + 选项 + 答案解析，支持单选/多选/Hotspot 题型
- 🌐 **中英文切换** — 顶部一键切换，题干/选项/解析/界面文字同步切换
- 🔢 **题号导航** — 侧边栏 452 题网格，颜色区分状态（未答/已答/收藏/当前）
- ⭐ **题目收藏** — 收藏/取消，"只看收藏"筛选模式
- ✅ **答题评分** — 提交后正确✓/错误✗反馈，显示正确答案和解析
- 📊 **进度追踪** — 已答数、正确率、收藏数，localStorage 持久化
- ⌨️ **键盘导航** — ← → 切换题目，空格/回车提交，F 收藏，R 重置

## 📁 项目结构

```
aws-aif-c01-exam/
├── index.html              # 主页面
├── css/
│   └── style.css           # 样式（响应式，移动端适配）
├── js/
│   ├── app.js              # 主控制器（渲染/答题/导航）
│   ├── i18n.js             # 中英文界面文字
│   ├── storage.js          # localStorage 封装
│   └── keyboard.js         # 键盘快捷键
├── data/
│   └── questions.json      # 452 题题库数据
├── scripts/
│   ├── extract_questions.py  # PDF 提取脚本
│   └── test_app.py           # Playwright 自动化测试
└── README.md
```

## 📊 数据统计

| 题型 | 数量 |
|------|------|
| 单选题 | 401 |
| 多选题 | 19 |
| **合计** | **420** |

数据来源：中英文双 PDF 按出现顺序配对合并，答案 100% 匹配，选项 0 缺失。
已移除 32 道 Hotspot 热点题（图形作答，不适合在线题库展示）。

## 🚀 本地运行

```bash
cd aws-aif-c01-exam
python3 -m http.server 8080
# 浏览器打开 http://localhost:8080/
```

## 🌐 部署到 GitHub Pages

1. 在 GitHub 创建仓库（如 `aws-aif-c01-exam`）
2. 推送代码：
   ```bash
   git init
   git add .
   git commit -m "AIF-C01 exam bank - 452 questions bilingual"
   git branch -M main
   git remote add origin https://github.com/Keren66/aws-aif-c01-exam.git
   git push -u origin main
   ```
3. 仓库 Settings → Pages → Source 选 `main` 分支 → Save
4. 等待 1-2 分钟，访问 `https://keren66.github.io/aws-aif-c01-exam/`

## 💾 数据存储

所有用户数据存储在浏览器 localStorage 中（每个浏览器/设备独立）：
- `aif_answers` — 答题记录 {题号: {selected, correct, answeredAt}}
- `aif_favorites` — 收藏列表
- `aif_lang` — 语言偏好 (zh/en)
- `aif_last_q` — 最后访问题号
- `aif_filter` — 筛选模式 (all/fav/wrong)

## 🛠️ 技术栈

- 纯静态 HTML + CSS + 原生 JavaScript（无框架/无依赖）
- PyMuPDF（PDF 提取）
- Playwright（自动化测试）

## 📝 数据提取

```bash
python3 scripts/extract_questions.py
```

从 `Downloads/` 目录下的中英文 PDF 提取题目，输出 `data/questions.json`。
