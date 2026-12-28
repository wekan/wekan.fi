#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
scratch="$(mktemp -d "${TMPDIR:?}/wekan-fi-menu.XXXXXXXX")"
trap 'rm -rf "$scratch"' EXIT
menu="$(printf '1\n0\n' | bash "$root/build.sh")"
grep -Fq '1) git pull' <<< "$menu"
grep -Fq '2) git push' <<< "$menu"
if printf '1\n9\n' | bash "$root/build.sh"; then exit 1; else test "$?" = 2; fi

# Use local repositories only. Exercise the pull from outside the site.
git init -q -b main "$scratch/origin"
git -C "$scratch/origin" -c user.name=Test -c user.email=test@example.org commit -qm initial --allow-empty
git clone -q "$scratch/origin" "$scratch/site"
cp "$root/build.sh" "$scratch/site/"
echo updated > "$scratch/origin/page"
git -C "$scratch/origin" add page
git -C "$scratch/origin" -c user.name=Test -c user.email=test@example.org commit -qm update
printf '1\n1\n' | bash "$scratch/site/build.sh"
test "$(cat "$scratch/site/page")" = updated
git -C "$scratch/site" checkout -q --detach
if bash "$scratch/site/build.sh" git-pull; then exit 1; else test "$?" = 1; fi
