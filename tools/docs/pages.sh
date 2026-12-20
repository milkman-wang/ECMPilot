#!/bin/sh
set -eu
case "${CF_PAGES_BRANCH:-}" in
  docs-production) export DOCS_PREVIEW=0 ;;
  docs-preview-[0-9]*) export DOCS_PREVIEW=1 ;;
  *) echo 'Unapproved Pages branch' >&2; exit 1 ;;
esac
npm ci --ignore-scripts --no-audit --no-fund
npm run docs:build
npm run docs:check
