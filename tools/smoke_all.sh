#!/bin/sh
# Run every browser walkthrough from the repository root. Prints one line each.
fail=0
for t in ${@:-help_smoke story_help_smoke placement_smoke game_return_smoke evidence_smoke visit_smoke resume_smoke recovery_smoke milestone1_smoke adventure_smoke selfstudy_smoke update_smoke offline_smoke route_smoke trace_smoke recorder_smoke}; do
  if timeout 600 python3 tools/$t.py >/tmp/$t.log 2>&1; then echo "PASS $t"; else echo "FAIL $t (see /tmp/$t.log)"; fail=1; fi
done
exit $fail
