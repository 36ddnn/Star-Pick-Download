# 星拾官网

星拾（Star Pick）双端软件的官网：桌面端 Star Pick PC 与手机端 星拾取图 的介绍、截图与下载入口。

## 页面

```
index.html        首页：双端介绍、功能索引、真实截图、下载区、常见问题
download.html     下载页：读 Gitee 发行版最新标签，拼出直链后自动跳转，附固定版本备份
changelog.html    更新日志：两端各自的最新一版改动与安装方式
assets/css/site.css
assets/js/version.js    Gitee 版本探测（api/v5 releases，10 分钟缓存，失败回落到内置版本）
assets/js/download.js   下载页倒计时跳转与取消
assets/js/site.js       淡入、年份、版本号填充、复制直链
assets/img/             品牌 logo 与两端真实运行截图
.github/workflows/pages.yml  推 main 后自动发布到 GitHub Pages
```

无框架、无构建，纯静态页面，直接丢到任意静态托管即可。

## 版本直链为什么单独做一页

发行包文件名里带版本号（`xingshiPC-1.0.4-setup.exe`），仓库一换版本旧直链就失效。
`download.html` 每次打开都先请求一次 Gitee API 拿最新标签，再按
`https://gitee.com/{owner}/{repo}/releases/download/v{版本}/{文件名}` 拼出直链，所以页面不用跟着改。

- 桌面端仓库：<https://gitee.com/dingyiyun/star-pick-pc>
- 手机端仓库：<https://gitee.com/dingyiyun/Star-Pick>
- 接口带 `Access-Control-Allow-Origin: *`，浏览器可直接跨域请求；仓库里的 `latest.json` 没有 CORS 头，不能用来做探测。
- 接口取不到时页面回落到内置版本号，按钮仍指向已知可用的固定地址。
- Gitee 的下载链只认浏览器访问，用下载工具直接抓会被拦。

## 本地预览

```bash
python -m http.server 8123
# 打开 http://127.0.0.1:8123/
```

## 远端与发布

- 远端：`origin` = `git@github.com:36ddnn/Star-Pick-Download.git`（SSH）
- 推送 `main` 后，`pages.yml` 会构建并发布到 GitHub Pages。
- 首次需要在仓库 Settings → Pages 把 Source 选成 **GitHub Actions**，之后每次 push 自动更新。

## 常用命令

```bash
git status                 # 查看改动
git add -A                 # 暂存全部改动
git commit -m "feat: 说明"  # 提交
git push origin main       # 推送到远端
```

提交信息用 `类型: 说明`，类型取 `feat` / `fix` / `docs` / `chore`。

## 项目级 Skill

```
.dsh/skills/aesthetic-upgrade/    审美外挂：设计方向、海报与网页动效
.dsh/skills/web-design-polish/    网页设计精修：视觉层级、排版与交互动效
```
