# 墨韵 MoYun - 项目上下文

## 项目概览
小说人物情绪音乐生成器。通过 LLM 分析小说中人物的性格特质与情绪状态，基于大五人格模型和情绪维度理论，生成结构化的音乐参数，并通过 Web Audio API 实时合成氛围音乐。

## 技术栈
- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI**: shadcn/ui + Tailwind CSS 4
- **LLM**: Local LLM provider abstraction
  - Primary: Doubao
  - Fallback: DeepSeek
- **Audio**: Web Audio API (自定义 MoodSynthesizer)

## 目录结构
```
src/
├── app/
│   ├── api/
│   │   └── analyze/
│   │       ├── characters/route.ts   # POST - LLM 识别人物
│   │       └── emotions/route.ts     # POST - LLM 分析性格情绪+音乐参数
│   ├── page.tsx                       # 主页面（四步工作流）
│   ├── layout.tsx                     # 根布局
│   └── globals.css                    # 全局样式 + 动画
├── lib/
│   ├── types.ts                       # 类型定义
│   ├── audio-synthesizer.ts           # Web Audio API 音乐合成器
│   └── utils.ts                       # 工具函数
└── components/ui/                     # shadcn/ui 组件
```

## 核心工作流
1. 用户输入小说片段
2. `/api/analyze/characters` - LLM 识别文本中的人物角色
3. 用户选择人物 → `/api/analyze/emotions` - LLM 分析性格(大五人格) + 情绪状态 + 音乐参数
4. 前端 `MoodSynthesizer` 根据音乐参数实时合成氛围音乐

## 开发命令
- `pnpm dev` - 启动开发服务器
- `pnpm build` - 构建生产版本
- `pnpm ts-check` - TypeScript 类型检查
- `pnpm lint` - ESLint 检查

## 关键设计决策
- **音乐生成**: 使用 Web Audio API 实时合成（非外部 API），基于情绪参数映射到音乐元素（调性、速度、织体等）
- **LLM 模型**: 使用 `doubao-seed-2-0-lite-260215` 平衡效果与速度
- **结构化输出**: LLM 输出严格 JSON 格式，前端解析渲染
- **设计风格**: 暗色文学主题，琥珀金 + 暮光紫配色，思源宋体标题
