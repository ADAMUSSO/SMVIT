#!/bin/bash
set -euo pipefail
project_dir="$(cd "$(dirname "$0")" && pwd)"
export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
action="${1:-build}"
shift "$(( $# > 0 ? 1 : 0 ))"
case "$action" in
  build|archive) ;;
  *) echo 'Usage: ./build.sh [build|archive] [xcodebuild arguments]'; exit 2 ;;
esac
exec xcodebuild -project "$project_dir/HlavickyScanner.xcodeproj" \
  -scheme HlavickyScanner -configuration Release \
  -destination 'generic/platform=iOS' \
  -derivedDataPath "${LUDO_DERIVED_DATA:-/private/tmp/hlavicky-scanner-build}" \
  -xcconfig "$project_dir/Config/Scanner.xcconfig" "$@" "$action"
