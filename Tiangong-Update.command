#!/bin/bash
set -euo pipefail
umask 077
cd -P -- "$(dirname -- "$0")"
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES
fail() { printf '\n%s\n' "$1" >&2; exit 1; }
state=.tiangong-update
pack=kubejs/contentpacks/Tiangong
[[ -d mods && -d kubejs ]] || fail '请将脚本放到 Ribcage 游戏目录，与 mods、kubejs 并排。'
for p in mods kubejs kubejs/contentpacks "$pack" "$state" "$state/source" "$state/repo.git"; do
    [[ ! -L "$p" ]] || fail "检测到链接 $p，已停止。"
done
[[ ! -e mods/tiangong-1.0.0.jar ]] || fail '请先移走旧版 tiangong-1.0.0.jar。'
git --version >/dev/null 2>&1 || fail '请先安装 Apple 命令行工具。'
mkdir -p "$state"
mkdir "$state/lock" 2>/dev/null || fail '另一份更新正在运行，或上次异常退出后留下了 .tiangong-update/lock。'
tmp= backup=
cleanup() {
    if [[ -n "$backup" && -d "$backup/Tiangong" && ! -e "$pack" ]]; then mv "$backup/Tiangong" "$pack" || printf '请从 %s 恢复旧版。\n' "$backup"; fi
    if [[ -n "$tmp" ]]; then rm -rf "$tmp"; fi
    rmdir "$state/lock"
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM
printf '天工开胸 · 请在退出游戏后更新。\n位置：%s\n' "$PWD"
url=https://github.com/JustinHO0/Tiangong-toolkit.git
export GIT_TERMINAL_PROMPT=0
valid() {
    [[ -f "$1/contentpack.json" && ! -L "$1/contentpack.json" ]] && grep -Eq '"id"[[:space:]]*:[[:space:]]*"tiangong_lens"' "$1/contentpack.json"
}
if [[ -e "$pack" ]]; then valid "$pack" || fail '同名目录不是已知的天工开胸，未覆盖。'; fi
tmp=$(mktemp -d "$state/stage.XXXXXX")
repo=$state/repo.git
if [[ ! -d "$repo" ]]; then git init --bare -q "$repo"; fi
fetchgit() { git --git-dir="$repo" "$@"; }
fetchgit -c http.lowSpeedLimit=512 -c http.lowSpeedTime=45 fetch --no-tags --depth=1 "$url" HEAD || fail '获取失败，安装目录未变。'
rev=$(fetchgit rev-parse --verify 'FETCH_HEAD^{commit}')
[[ $(fetchgit cat-file -t "$rev:$pack") == tree ]] || fail "仓库默认分支缺少 $pack。"
entries=$(fetchgit ls-tree -r "$rev:$pack")
if printf '%s\n' "$entries" | grep -Ev '^100(644|755) blob ' >/dev/null; then fail '发现链接或子模块，未安装。'; fi
fetchgit archive --format=tar "$rev:$pack" | tar -xf - -C "$tmp"
valid "$tmp" || fail '内容包标识不符。'
for f in startup_scripts/tiangong.js startup_scripts/lens_events.js client_scripts/lens.js client_scripts/projector.js client_scripts/library.js server_scripts/blueprint.js startup_scripts/blueprint.js assets/tiangong/shaders/post/lens.json; do
    [[ -s "$tmp/$f" ]] || fail "版本缺少 $f，未安装。"
done
printf '%s\n' "$url" > "$state/source"
mkdir -p kubejs/contentpacks
if [[ -d "$pack" ]]; then
    if diff -qr "$tmp" "$pack" >/dev/null; then echo "已是最新版 ${rev:0:10}。"; exit 0; fi
    backup=$(mktemp -d "$state/backup.XXXXXX")
    mv "$pack" "$backup/Tiangong"
    echo "旧版备份：$backup/Tiangong"
fi
mv "$tmp" "$pack"
tmp=
echo "天工开胸更新完成：${rev:0:10}。请重新启动游戏。"
