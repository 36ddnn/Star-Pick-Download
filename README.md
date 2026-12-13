# 星拾官网

星拾官网的工作区。

## 目录

```
.dsh/skills/          项目级 Skill（仅本工作区生效）
├── aesthetic-upgrade/   审美外挂：设计方向、海报与网页动效
└── web-design-polish/   网页设计精修：视觉层级、排版与交互动效
```

## 常用命令

```bash
git status                 # 查看改动
git add -A                 # 暂存全部改动
git commit -m "feat: 说明"  # 提交
git log --oneline          # 查看历史
```

提交信息建议用 `类型: 说明`，类型取 `feat` / `fix` / `docs` / `chore`。

## 说明

- 仓库只在本地维护，尚未配置远端。
- `.memsearch/`、`node_modules/`、构建产物与环境变量文件已排除在版本库外。
