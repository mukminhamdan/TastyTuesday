#!/usr/bin/env bash
# cut-segments.sh <in.mp4> <out.mp4> <a-b> [<a-b> ...]
# Joins only the used ranges (whole seconds, in order) of a long clip into one short clip, so it can be colour graded
# quickly (skill color-grade). In the episode, map original seconds with a SEG table (see src/episodes/sup-ayam.ts).
set -euo pipefail
in=$1; out=$2; shift 2
tmp=$(mktemp -d)
i=0
for r in "$@"; do
  a=${r%-*}; b=${r#*-}
  ffmpeg -nostdin -v error -y -ss "$a" -i "$in" -t "$(python3 -c "print($b - $a)")" -c:v libx264 -preset veryfast -crf 16 -g 30 \
    -c:a aac -b:a 192k "$tmp/s$i.mp4"
  echo "file 's$i.mp4'" >> "$tmp/list.txt"
  i=$((i + 1))
done
ffmpeg -nostdin -v error -y -f concat -safe 0 -i "$tmp/list.txt" -c copy "$out"
rm -rf "${tmp:?}"
echo "$out $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out")s"
