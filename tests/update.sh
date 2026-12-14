#!/usr/bin/env bash
# Git real em diretório temporário. Sem acesso ao serviço ou ao banco do operador.
set -euo pipefail
script=$(realpath scripts/update.sh)
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
export HOME="$tmp" PATH="$tmp/bin:$PATH"
mkdir "$tmp/bin"
cd "$tmp"
cat > bin/systemctl <<'EOF'
#!/bin/bash
case "$2" in
  show) pwd ;;
  stop) echo down > "$HOME/state" ;;
  start) if [[ -f $HOME/badstart ]]; then rm "$HOME/badstart"; exit 1; fi; echo up > "$HOME/state" ;;
  is-active) grep -q up "$HOME/state" ;;
esac
EOF
cat > bin/docker <<'EOF'
#!/bin/bash
case "$*" in
  *pg_dump*) echo dump ;;
  *pg_restore*) grep -q dump && [[ ! -f $HOME/badbackup ]] ;;
  *) exit 1 ;;
esac
EOF
cat > bin/npm <<'EOF'
#!/bin/bash
set -e
echo "$*" >> "$HOME/log"
case "$*" in
  ci) mkdir -p node_modules/.bin; touch node_modules/.bin/next; chmod +x node_modules/.bin/next ;;
  'run build') mkdir .next; git rev-parse HEAD > .next/BUILD_ID; test ! -f "$HOME/badbuild" ;;
  'run cyber -- migrate') test ! -f "$HOME/badmigration" ;;
  'run vpn -- check') test -s .next/BUILD_ID ;;
  *) exit 1 ;;
esac
EOF
chmod +x bin/*
git init -qb main upstream
cd upstream
git config user.name Test
git config user.email test@example.invalid
printf '.env\n.next\nnode_modules\nsrc/generated\n' > .gitignore
mkdir src
echo old > src/page
git add .
git commit -qm old
cd ..
git clone -q upstream app
cd app
mkdir .next
echo up > "$HOME/state"
echo old > .next/BUILD_ID
touch .env
cp "$script" .git/bootstrap
publish() {
  (cd ../upstream; git add .; git commit -qm update)
}
mkdir ../upstream/scripts
cp "$script" ../upstream/scripts/update.sh
publish
bash .git/bootstrap
grep -qx ci "$HOME/log"
grep -qx 'run cyber -- migrate' "$HOME/log"
: > "$HOME/log"
scripts/update.sh
grep -qx 'run vpn -- check' "$HOME/log"
test "$(wc -l < "$HOME/log")" = 1
old=$(git rev-parse HEAD)
echo new > ../upstream/src/page
publish
echo edit >> src/page
if scripts/update.sh; then exit 1; fi
grep -qx edit src/page
echo old > src/page
touch "$HOME/badbackup"
if scripts/update.sh; then exit 1; fi
grep -q up "$HOME/state"
rm "$HOME/badbackup"
touch "$HOME/badbuild"
if scripts/update.sh; then exit 1; fi
grep -qx "$old" .next/BUILD_ID
test "$(git rev-parse HEAD)" = "$old"
grep -q up "$HOME/state"
rm "$HOME/badbuild"
touch "$HOME/badstart"
if scripts/update.sh; then exit 1; fi
grep -qx "$old" .next/BUILD_ID
grep -q up "$HOME/state"
scripts/update.sh
grep -qx new src/page
if grep -Eq 'ci|migrate' "$HOME/log"; then exit 1; fi
touch ../upstream/package-lock.json
mkdir -p ../upstream/prisma/migrations
touch ../upstream/prisma/migrations/new.sql
publish
touch "$HOME/badmigration"
if scripts/update.sh; then exit 1; fi
grep -qx ci "$HOME/log"
grep -qx 'run cyber -- migrate' "$HOME/log"
grep -q down "$HOME/state"
echo 'Testes do atualizador concluídos.'
