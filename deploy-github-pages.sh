#!/usr/bin/env bash
set -euo pipefail

REPO_NAME="${1:-worldcup-recap-dashboard}"

if ! command -v gh >/dev/null 2>&1; then
  echo "GitHub CLI gh 未安装。请先安装 gh。" >&2
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "尚未登录 GitHub。请先运行：gh auth login" >&2
  exit 1
fi

OWNER="$(gh api user --jq .login)"

if [ ! -d .git ]; then
  git init
  git branch -M main
fi

git add index.html styles.css app.js README.md .nojekyll deploy-github-pages.sh
if ! git diff --cached --quiet; then
  git commit -m "Deploy World Cup recap dashboard"
fi

if ! git remote get-url origin >/dev/null 2>&1; then
  gh repo create "$OWNER/$REPO_NAME" --public --source=. --remote=origin --push
else
  git push -u origin main
fi

gh api --method POST "repos/$OWNER/$REPO_NAME/pages" \
  -F "source[branch]=main" \
  -F "source[path]=/" >/dev/null 2>&1 || \
gh api --method PUT "repos/$OWNER/$REPO_NAME/pages" \
  -F "source[branch]=main" \
  -F "source[path]=/" >/dev/null

echo "GitHub Pages 已配置。发布地址："
echo "https://$OWNER.github.io/$REPO_NAME/"
echo "首次发布通常需要 1-3 分钟生效。"
