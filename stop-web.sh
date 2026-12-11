#!/usr/bin/env bash
# Stop the Oddly web dev server (expo start --web on :8081).
# Usage: ./stop-web.sh
PIDS=$(netstat -ano 2>/dev/null | grep ':8081' | grep LISTENING | awk '{print $NF}' | sort -u)
if [ -z "$PIDS" ]; then echo "nothing on :8081"; exit 0; fi
for pid in $PIDS; do taskkill //PID "$pid" //F && echo "stopped PID $pid"; done
