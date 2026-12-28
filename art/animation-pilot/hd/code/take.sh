#!/bin/bash
# take.sh <animal>-<sheet> ... : moves the newest Drive downloads (oldest first) into raw/
cd /mnt/project-files/animation-pilot/hd; n=$#; mapfile -t f < <(ls -t /tmp/claude-tool-results/*/mcp-Google_Drive-blob*.webp | head -$n | tac); i=0
for a in "$@"; do cp "${f[$i]}" raw/$a.webp; echo "$a <- $(basename ${f[$i]}) $(stat -c%s ${f[$i]})"; i=$((i+1)); done
