#!/bin/sh
# Records the demo video: runs UITests/DemoFlowTests on a simulator while recording its screen.
# Usage: ios/media/record_demo.sh [simulator UDID]   (default: the first available "iPhone 18 Pro Max")
# Use a simulator with no other photos from this year (for example right after `xcrun simctl erase <UDID>`):
# the test picks the one photo that Photos labels without a year.
# Uses report_29: its HbA1c value is read with low confidence, so it shows a "check this" warning.
# Output in ios/media/: demo.mp4 (H.264), demo.gif and screenshots/*.png
set -eu
cd "$(dirname "$0")/.."
SIM=${1:-$(xcrun simctl list devices available | grep -m1 'iPhone 18 Pro Max (' | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')}
OUT=media
DD=$(mktemp -d)
mkdir -p "$OUT/screenshots"

xcrun simctl boot "$SIM" 2>/dev/null || true
xcrun simctl bootstatus "$SIM" -b >/dev/null
sleep 5  # Photos may drop media added the moment boot finishes
xcrun simctl ui "$SIM" appearance light
xcrun simctl status_bar "$SIM" override --time 9:41 --batteryState charged --batteryLevel 100 \
  --cellularMode active --cellularBars 4 --wifiBars 3 --dataNetwork wifi
xcrun simctl addmedia "$SIM" ../python/data/synthetic/report_29.jpg

xcodebuild build-for-testing -project LabFahmi.xcodeproj -scheme LabFahmi \
  -destination "id=$SIM" -derivedDataPath "$DD" -quiet

xcrun simctl io "$SIM" recordVideo --codec=h264 --force "$OUT/raw.mp4" &
REC=$!
sleep 2
REC_START=$(python3 -c 'import time; print(time.time() - 2)')
TEST_RUNNER_DEMO_SHOTS_DIR="$PWD/$OUT/screenshots" xcodebuild test-without-building \
  -project LabFahmi.xcodeproj -scheme LabFahmi -destination "id=$SIM" -derivedDataPath "$DD" \
  -only-testing:LabFahmiUITests/DemoFlowTests -parallel-testing-enabled NO -quiet || STATUS=$?
kill -INT "$REC"; wait "$REC" || true
xcrun simctl status_bar "$SIM" clear
[ "${STATUS:-0}" = 0 ] || { echo "DemoFlowTests failed"; exit 1; }

# Trim to the test's own start and end marks (minus the runner start-up before the app appears).
START=$(python3 -c "print(max(0, $(cat "$OUT/screenshots/start.time") - $REC_START - 0.5))")
END=$(python3 -c "print($(cat "$OUT/screenshots/end.time") - $REC_START + 0.5)")
rm "$OUT"/screenshots/*.time
swift media/make_gif.swift "$OUT/raw.mp4" "$OUT/demo.mp4" "$OUT/demo.gif" "$START" "$END"
rm "$OUT/raw.mp4"
ls -lh "$OUT"
