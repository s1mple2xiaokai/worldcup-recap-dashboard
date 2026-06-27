# 2026 世界杯半全场复盘看板

这是一个可直接部署到 GitHub Pages 的静态网站。

## 本地预览

```bash
python3 -m http.server 8787
```

打开：`http://localhost:8787`

## 发布到 GitHub Pages

先登录 GitHub CLI：

```bash
gh auth login
```

然后在本目录运行：

```bash
./deploy-github-pages.sh worldcup-recap-dashboard
```

发布后地址通常是：

```text
https://你的GitHub用户名.github.io/worldcup-recap-dashboard/
```

## 数据源

页面运行时读取：

```text
https://raw.githubusercontent.com/openfootball/worldcup.json/master/2026/worldcup.json
```

当前页面覆盖完整 104 场比赛，已完赛比赛用于半全场、比分出现次数、总进球数出现次数统计，待赛和待定对阵保留在列表中。
