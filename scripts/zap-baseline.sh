#!/usr/bin/env bash
# OWASP ZAP baseline scan inside the running `zaproxy` container.
# Requires the production server on the host (pnpm start, :3000) and resolves
# the host from inside the container via host.containers.internal.
#
# zap-baseline.py alone fails here: it expects to own the ZAP home directory,
# which the long-running daemon on :9200 already holds. So: let the python
# script generate /zap/wrk/zap.yaml, then run the Automation Framework inline
# (`-cmd`) with a separate home (`-dir /tmp/zaphome`).
# Usage: scripts/zap-baseline.sh [target-path]
set -u

TARGET_PATH="${1:-/en}"
HOST_IP="$(podman exec zaproxy getent hosts host.containers.internal | awk '{print $1}')"
TARGET="http://${HOST_IP}:3000${TARGET_PATH}"
OUT_DIR="reports/e2e/security/baseline"
mkdir -p "$OUT_DIR"

echo "ZAP baseline against $TARGET"
# Generates /zap/wrk/zap.yaml; exits non-zero on the missing summary file, which
# the inline autorun below replaces. Tolerate that one step.
podman exec zaproxy zap-baseline.py -t "$TARGET" -J baseline.json -r baseline.html -I "" || true

podman exec zaproxy sh -c 'zap.sh -cmd -dir /tmp/zaphome -autorun /zap/wrk/zap.yaml'

podman cp zaproxy:/zap/wrk/baseline.json "$OUT_DIR/baseline.json"
podman cp zaproxy:/zap/wrk/baseline.html "$OUT_DIR/baseline.html"
echo "Reports: $OUT_DIR/baseline.json $OUT_DIR/baseline.html"
