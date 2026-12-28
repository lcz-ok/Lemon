window.LEMON_CONFIG = {
  githubUser: "lcz-ok",
  excludedRepos: ["lcz-bbroot-com", "nmjt"],
  downloadProxy: "https://gh-proxy.com/",
  projectOverrides: {
    "minimind-pro": {
      subtitle: "AI 训练工作台 / Windows · macOS · Linux · Android",
      description: "把训练 MiniMind 的命令全部变成按钮：导入数据、调参、启动训练、实时看 loss、管理权重，训练完直接对话测试。",
      longDescription: "MiniMind Pro 是一个图形化的大模型训练工作台。导入数据、选择参数、启动训练、实时查看 loss 曲线、管理模型产物、训练完直接对话测试，全程点选完成，不用再记任何命令行参数。同一套界面同时提供 Windows / macOS / Linux 电脑应用与 Android 手机应用，训练中途保存的权重会自动归档。",
      features: [
        "数据管理：导入 JSON / JSONL 数据集，TXT / Markdown 一键转训练集",
        "可视化训练：预训练、全参 SFT、LoRA、DPO 四类任务",
        "实时监控 loss、学习率、进度与耗时，支持中途停止并保留权重",
        "模型管理：统一查看、下载、删除训练产物",
        "流式对话测试，可调温度 / top_p / 生成长度",
        "环境管家：自动检测 Python / PyTorch / CUDA，缺失可一键安装"
      ],
      icon: "cube"
    },
    "polyforge-studio": {
      subtitle: "多语言构建工作台 / 逆向实验室 · Android",
      description: "AI 辅助的多语言构建工作台，内置只读逆向实验室，并配套 Android 客户端应用。",
      longDescription: "PolyForge Studio 是一个 AI 辅助、多语言的构建工作台，包含一个只读的逆向实验室（read-only reverse lab），并提供配套的 Android 应用。详细说明请进入 GitHub 仓库查看源码与文档。",
      features: ["AI 辅助的多语言构建工作流", "内置只读逆向实验室", "配套 Android 客户端"],
      icon: "layers"
    },
    "scientific-calculator": {
      subtitle: "科学计算器 / Windows · Android",
      description: "功能完整的科学计算器，提供 Windows 桌面版与 Android 手机版，界面与功能对齐 Google 计算器。",
      longDescription: "一个功能完整的科学计算器，提供 Windows 桌面版（.exe）与 Android 手机版（.apk）两个平台的程序，界面与功能对齐 Google 计算器。",
      features: [
        "基础与科学运算：幂、任意次方根、阶乘、对数、三角函数",
        "Inv 反函数模式与 Deg / Rad 角度单位切换",
        "存储器按键 MC / M+ / M− / MR",
        "长按任意按键等于连续点击该按键",
        "启动自动检测更新，下载支持断点续传与进度保留"
      ],
      icon: "bolt"
    },
    Code: {
      subtitle: "AI 编程助手 / Android · Windows",
      description: "AI 编程助手，提供安卓 APK 与电脑端应用，使用邮箱账号体系，内置 12 个预设头像与双主题。",
      longDescription: "Code 是一款 AI 编程助手，提供安卓 APK 与电脑端应用。界面使用邮箱账号体系，内置 12 个预设人机头像，默认「炫酷」极光主题，可切换「简朴」浅色主题。安卓端与桌面端都是本地打包应用，数据默认保存在本机，管理员可在后台把数据同步到 GitHub。",
      features: [
        "邮箱账号体系，内置 12 个预设人机头像",
        "「炫酷」极光主题与「简朴」浅色主题可切换",
        "本地数据存储，管理员可同步到 GitHub",
        "启动自动检测更新，可跳过指定版本",
        "安卓 APK 与 Windows 免安装包"
      ],
      icon: "terminal"
    },
    Learn: {
      subtitle: "语言 + 数学学习 / LinguaVerse · MathVerse",
      description: "一个仓库两个独立学习站点：LinguaVerse 语言站与 MathVerse 数学站，网页、手机与电脑共用账号和云端进度。",
      longDescription: "一个仓库，两个互不混杂的学习站点，账号与云端进度通用。语言站 LinguaVerse 支持英语、日语、韩语、法语、德语、西班牙语、意大利语、葡萄牙语、俄语；数学站 MathVerse 从初一一路学到高等数学。",
      features: [
        "LinguaVerse：9 种语言，每门内置 12,000+ 单词与 12,000+ 句子",
        "五级难度：小学 → 初中 → 高中 → 大学 → 高级交流",
        "词汇、语法、口语跟读、听力四大练习",
        "MathVerse：8 个阶段、72 节核心课程、363 张公式卡片",
        "网页、Android APK 与桌面客户端共用同一账号"
      ],
      icon: "play"
    },
    planet: {
      subtitle: "星球模拟器 / Android",
      description: "Kotlin 编写的星球模拟器项目，Release 页面提供 Android 安装包。",
      longDescription: "星球模拟器（Planet Simulator）是一个 Kotlin 编写的 Android 应用项目，安装包通过 GitHub Release 发布。完整说明请进入 GitHub 仓库查看。",
      features: [],
      icon: "cube"
    },
    Android: {
      subtitle: "SystemDebugger / Android",
      description: "Android 应用项目，最新 Release 提供 SystemDebugger.apk 安装包。",
      longDescription: "Android 应用项目，通过 GitHub Release 发布 SystemDebugger.apk 安装包。完整说明请进入 GitHub 仓库查看。",
      features: [],
      icon: "terminal"
    }
  }
};
