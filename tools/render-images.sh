#!/usr/bin/env bash
# Renders the social preview image and the touch icon from the HTML sources in tools/.
# Needs a Chromium-based browser (Edge or Chrome). Run from the repo root:
#   bash tools/render-images.sh
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"

browser="${BROWSER_BIN:-}"
if [ -z "$browser" ]; then
  for c in \
    "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
    "/c/Program Files/Google/Chrome/Application/chrome.exe" \
    "$(command -v chromium || true)" \
    "$(command -v google-chrome || true)"; do
    if [ -n "$c" ] && [ -x "$c" ]; then browser="$c"; break; fi
  done
fi
[ -n "$browser" ] || { echo "no Chromium-based browser found, set BROWSER_BIN" >&2; exit 1; }

to_url() {
  if command -v cygpath >/dev/null 2>&1; then
    echo "file:///$(cygpath -m "$1")"
  else
    echo "file://$1"
  fi
}
to_native() {
  if command -v cygpath >/dev/null 2>&1; then cygpath -w "$1"; else echo "$1"; fi
}

render() { # src.html out.png width height
  "$browser" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --virtual-time-budget=2000 --window-size="$3,$4" \
    --screenshot="$(to_native "$2")" "$(to_url "$1")" >/dev/null 2>&1
  echo "wrote $2"
}

render "$root/tools/og.html"         "$root/public/og.png"               1200 630
render "$root/tools/touch-icon.html" "$root/public/apple-touch-icon.png" 180 180
