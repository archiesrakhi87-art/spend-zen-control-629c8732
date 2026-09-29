#!/usr/bin/env bash
# Builds out/audio.m4a: your track from 00:00, extended to 35 s by looping the last
# three beat-aligned bars (123 BPM), with a soft fade-in and fade-out.
set -euo pipefail
cd "$(dirname "$0")"
FF="${FFMPEG:-ffmpeg}"
mkdir -p out
# beat n = 0.455 + n * 0.487805 ; play beats 0..60 (29.72 s), jump back to beat 48 (23.87 s)
$FF -y -hide_banner -loglevel error -i media/music.mp3 -i media/music.mp3 -filter_complex "
 [0:a]atrim=0:29.80,asetpts=PTS-STARTPTS[a1];
 [1:a]atrim=23.87:29.15,asetpts=PTS-STARTPTS[a2];
 [a1][a2]acrossfade=d=0.08:c1=tri:c2=tri,atrim=0:35,afade=t=in:st=0:d=1.2,afade=t=out:st=32.6:d=2.4[out]" \
 -map "[out]" -ar 44100 -ac 2 -c:a aac -b:a 192k out/audio.m4a
