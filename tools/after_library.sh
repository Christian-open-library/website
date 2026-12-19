#!/bin/bash
# Runs after the 5:37 website nightly (same cron line): if the library's own nightly (library-connector
# deploy/update.sh, 00:30) is still building at that time, wait for it to finish and run tools/nightly.sh again, so
# the home page's live count and the Browse list follow that night's build the same day, not the next morning
# (2026-12-19). It only waits on the update's lock and never takes it while the update runs. Waits at most 18 hours.
# To put back the old timing: remove this script's part of the cron line.
set -u
L="${COL_CONNECTOR:-$HOME/library-connector}/data/update.lock"
[ -e "$L" ] || exit 0
if flock -n "$L" true; then exit 0; fi   # no update running: the 5:37 run already used the live build
echo "$(date '+%F %T') library update still running: waiting for it"
if ! flock -w 64800 "$L" true; then echo "$(date '+%F %T') gave up waiting after 18 h"; exit 0; fi
exec "$(dirname "$(readlink -f "$0")")/nightly.sh"
