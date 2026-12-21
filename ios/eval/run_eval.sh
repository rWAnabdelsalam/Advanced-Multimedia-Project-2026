#!/bin/sh
# Measures the iOS app end to end on the 30 synthetic reports, on a connected iPhone.
# Usage: ios/eval/run_eval.sh <iPhone UDID> <development team ID>
# Writes ios/eval/ios_results.csv (one row per value read) and ios/eval/ios_summary.txt.
set -eu
cd "$(dirname "$0")/.."
LOG=$(mktemp)
xcodebuild test -project LabFahmi.xcodeproj -scheme LabFahmi -destination "id=$1" \
  -allowProvisioningUpdates DEVELOPMENT_TEAM="$2" \
  -only-testing:LabFahmiTests/EndToEndAccuracyTests > "$LOG" 2>&1 || { tail -30 "$LOG"; exit 1; }
grep '^EVAL,' "$LOG" | sed 's/^EVAL,//' > eval/ios_results.csv
grep '^EVALSUMMARY' "$LOG" | sed 's/^EVALSUMMARY //' > eval/ios_summary.txt
cat eval/ios_summary.txt
