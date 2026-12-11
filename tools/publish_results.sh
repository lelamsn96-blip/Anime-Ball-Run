#!/bin/sh
# Usage: publish_results.sh NAME FILE...   Saves CI output on the ci-results branch.
set -e
name=$1; shift
dir=$(mktemp -d)
git -C "$dir" init -q
git -C "$dir" remote add origin "https://x-access-token:${GITHUB_TOKEN}@github.com/${GITHUB_REPOSITORY}"
if git -C "$dir" fetch -q --depth 1 origin ci-results; then git -C "$dir" checkout -q -b ci-results FETCH_HEAD
else git -C "$dir" checkout -q --orphan ci-results; fi
mkdir -p "$dir/$name"
for f in "$@"; do if [ -e "$f" ]; then cp "$f" "$dir/$name/"; fi; done
git -C "$dir" add -A
git -C "$dir" -c user.name=github-actions -c user.email=github-actions@users.noreply.github.com commit -qm "$name results for ${GITHUB_SHA}" || exit 0
for i in 1 2 3; do
  git -C "$dir" push -q origin HEAD:ci-results && exit 0
  sleep 5
  git -C "$dir" -c user.name=github-actions -c user.email=github-actions@users.noreply.github.com pull -q --rebase origin ci-results
done
exit 1
