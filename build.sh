#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")" && pwd)"
command="${1:-}"
if [ -z "$command" ]; then
  printf '1) Git
4) Stop all builds in GitHub Actions
6) Releases
0) Exit
Selection: '
  read -r choice
  case "$choice" in
    1)
      printf '1) git pull
2) git push
0) Exit
Selection: '
      read -r choice
      case "$choice" in
        1) command=git-pull ;;
        2) command=git-push ;;
        0) exit 0 ;;
        *) echo 'Invalid selection' >&2; exit 2 ;;
      esac ;;
    6)
      printf '1) Release All
2) Release All Missing
0) Exit
Selection: '
      read -r choice
      case "$choice" in
        1) command=release-all ;;
        2) command=release-all-missing ;;
        0) exit 0 ;;
        *) echo 'Invalid selection' >&2; exit 2 ;;
      esac ;;
    4) command=stop-builds ;;
    0) exit 0 ;;
    *) echo 'Invalid selection' >&2; exit 2 ;;
  esac
else
  shift
fi

sync_branch() {
  git fetch origin "$branch" || return 1
  git merge --ff --no-edit --autostash FETCH_HEAD || return 1
  # Restoring the autostash can leave conflicts even after a successful merge.
  git diff --quiet --diff-filter=U || {
    echo 'Resolve conflicts before continuing.' >&2
    return 1
  }
  git status --short --branch
}

case "$command" in
  git-pull|git-push)
    if [ "$#" -ne 0 ]; then
      echo "$command takes no arguments" >&2
      exit 2
    fi
    cd "$root"
    branch="$(git symbolic-ref --quiet --short HEAD)" || {
      echo 'Check out a branch first.' >&2
      exit 1
    }
    for state in MERGE_HEAD REBASE_HEAD CHERRY_PICK_HEAD REVERT_HEAD rebase-merge rebase-apply; do
      if [ -e "$(git rev-parse --git-path "$state")" ]; then
        echo 'Finish the current Git operation first.' >&2
        exit 1
      fi
    done
    sync_branch
    if [ "$command" = git-push ]; then
      if ! git push origin "$branch"; then
        echo 'Push failed. Syncing and retrying once.' >&2
        sync_branch
        git push origin "$branch"
      fi
    fi ;;
  release-all|release-all-missing|stop-builds) exec bash "$root/releases/$command.sh" "$@" ;;
  *) echo "Usage: $0 [git-pull|git-push|release-all|release-all-missing|stop-builds] [--check] [version]" >&2; exit 2 ;;
esac
