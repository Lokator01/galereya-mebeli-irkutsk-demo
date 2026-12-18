#!/usr/bin/env bash
set -euo pipefail
out="${1:?pass an absolute zip destination}"
[[ "$out" == /* ]] || { echo "Use an absolute zip destination"; exit 1; }
[[ ! -e "$out" ]] || { echo "Choose a new zip destination"; exit 1; }
base="$(cd "$(dirname "$0")/.." && pwd)"
cd "$base"
[[ -s dist/index.html ]] || { echo "Build dist before packaging"; exit 1; }
[[ -z "$(git status --porcelain --untracked-files=normal)" ]] || { echo "Commit and review source files before packaging"; exit 1; }
stage="$(mktemp -d)"
trap 'rm -rf -- "$stage"' EXIT
slug=Galereya-Mebeli-Irkutsk
git archive --format=tar --prefix="$slug/" HEAD | tar -xf - -C "$stage"
cp -a dist "$stage/$slug/dist"
mkdir -p "$stage/$slug/offline"
cp -a public/art "$stage/$slug/offline/art"
node scripts/offline-demo.mjs "$stage/$slug/offline/open-offline.html"
cat > "$stage/$slug/00-Start-Here.txt" <<'INFO'
Галерея Мебели / Иркутск

Для быстрого просмотра распакуйте архив полностью, откройте
папку offline, затем open-offline.html в Chrome или Edge.
Файл должен оставаться рядом с папкой art.
Для альтернативного запуска см. README.md.

Проект показывает тестовую заявку и не отправляет её в интернет.
Эскизы и 3D созданы для демо. Реальные фотографии выставочного зала находятся в отдельной галерее и подписаны.
INFO
(cd "$stage" && zip -q -r "$out" "$slug")
unzip -tq "$out"
