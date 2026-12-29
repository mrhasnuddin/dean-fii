#!/bin/sh
# Baked PNGs in .cache/desk to the pictures the page loads. Needs an ffmpeg with libwebp.
F="${FFMPEG:-$(ls -d "$LOCALAPPDATA"/Microsoft/WinGet/Packages/Gyan.FFmpeg*/ffmpeg*/bin/ffmpeg.exe 2>/dev/null | head -1)}"
O=public/media/desk; mkdir -p "$O"
for p in .cache/desk/plate-*.png; do
  n=$(basename "$p" .png)
  "${F:-ffmpeg}" -v error -y -i "$p" -c:v libwebp -quality "${Q:-82}" -compression_level 6 -preset photo "$O/${n#plate-}.webp" &
done
wait; ls -la "$O"
