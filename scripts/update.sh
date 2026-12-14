#!/usr/bin/env bash
# Ubuntu, instalação existente com o serviço de usuário skillroute-vpn.
set -Eeuo pipefail
umask 077
cd "$(dirname "$0")/.."
fail() { echo "$*" >&2; exit 1; }
service() { systemctl --user "$@" skillroute-vpn; }
health() {
  service is-active --quiet &&
    npm run vpn -- check &&
    service is-active --quiet
}
exec 9>.git/skillroute.lock
flock -n 9 || fail 'Outra atualização está em andamento.'
[[ $(git branch --show-current) == main ]] || fail 'Use a branch main.'
dirty=$(git status --porcelain)
[[ -z $dirty ]] || fail 'Há arquivos locais pendentes. Confira git status.'
[[ -f .env && -f .next/BUILD_ID ]] || fail 'Instalação existente com .env e build necessária.'
[[ $(systemctl --user show skillroute-vpn -p WorkingDirectory --value) == "$PWD" ]] ||
  fail 'A pasta do serviço difere da pasta atual.'
export ROSTER_LAB=false
old=$(git rev-parse HEAD)
git fetch origin main
target=$(git rev-parse FETCH_HEAD)
git merge-base --is-ancestor "$old" "$target" || fail 'Histórico divergente. Atualização cancelada.'
marker=.next/skillroute-revision
base=$(cat "$marker" 2>/dev/null || true)
if [[ $old == "$target" && $base == "$target" ]]; then
  health || fail 'Versão atual instalada, mas serviço indisponível.'
  echo 'Já está atualizado.'
  exit 0
fi
echo "Atualização de $old para $target"
git diff --stat "$old" "$target"
deps=0
migrate=0
if [[ -z $base ]] || ! git merge-base --is-ancestor "$base" "$target"; then
  deps=1
  migrate=1
else
  git diff --quiet "$base" "$target" -- package.json package-lock.json .npmrc || deps=1
  git diff --quiet "$base" "$target" -- prisma/migrations prisma/schema.prisma || migrate=1
fi
[[ -x node_modules/.bin/next ]] || deps=1
service is-active --quiet || fail 'O serviço precisa estar ativo antes da atualização.'
backup="$HOME/.local/state/skillroute/backups"
mkdir -p "$backup"
dump=$(mktemp "$backup/$(date +%Y%m%d-%H%M%S)-XXXXXXXX.dump")
docker compose exec -T db pg_dump -U skillroute -Fc skillroute_cyber > "$dump"
[[ -s $dump ]] || fail 'Backup vazio.'
docker compose exec -T db pg_restore -f /dev/null < "$dump"
echo "Backup verificado em $dump"

saved=$(mktemp -d .git/skillroute-previous.XXXXXXXX)
echo "$old" > "$saved/revision"
phase=prepare
recover() {
  local status=$?
  trap - EXIT HUP INT TERM
  echo "Atualização interrompida. Versão anterior em $saved. Backup em $dump." >&2
  if [[ $phase == database ]]; then
    service stop
    echo 'Migração iniciada. Serviço parado para revisão do banco antes de reverter.' >&2
  else
    service stop
    if [[ $(git rev-parse HEAD) == "$target" && $old != "$target" ]]; then
      git reset --keep "$old"
    fi
    for dir in .next src/generated node_modules; do
      if [[ -d $saved/$dir ]]; then
        if [[ -e $dir ]]; then mv "$dir" "$saved/failed-$(basename "$dir")"; fi
        mv "$saved/$dir" "$dir"
      fi
    done
    service start
    health
    echo 'Serviço anterior restaurado.' >&2
  fi
  exit "$status"
}
trap recover EXIT
trap 'exit 1' HUP INT TERM
service stop
mkdir "$saved/src"
mv .next "$saved/"
if [[ -d src/generated ]]; then mv src/generated "$saved/src/"; fi
if (( deps )) && [[ -d node_modules ]]; then mv node_modules "$saved/"; fi
git merge --ff-only "$target"
if (( deps )); then npm ci; fi
npm run build
test -s .next/BUILD_ID
if (( migrate )); then
  phase=database
  npm run cyber -- migrate
fi
service start
health
echo "$target" > "$marker"
trap - EXIT HUP INT TERM
rm -rf -- "$saved"
echo "SkillRoute atualizado e ativo em $target."
