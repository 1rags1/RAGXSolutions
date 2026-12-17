# Homepage background video

The hero video (`assets/video/hero-*.mp4|webm`, `hero-poster.jpg`) is drawn from code in
`scene.html`, so RAGX owns it outright: no stock license to track.

Re-render (needs Node, Playwright and ffmpeg):

```
node tools/hero-video/render.js 360      # writes 12 s of frames to /tmp/vid/frames
# then encode, from /tmp/vid:
ffmpeg -framerate 30 -i frames/f%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 26 -maxrate 1200k -bufsize 2400k -movflags +faststart -an hero-720.mp4
ffmpeg -framerate 30 -i frames/f%04d.jpg -vf scale=854:480 -c:v libx264 -pix_fmt yuv420p -crf 28 -maxrate 600k -bufsize 1200k -movflags +faststart -an hero-480.mp4
ffmpeg -framerate 30 -i frames/f%04d.jpg -c:v libvpx-vp9 -b:v 0 -crf 40 -an hero-720.webm
```

## Swapping in stock footage later

A free Pexels or Pixabay clip works too (both licenses allow commercial use without credit).
Pick 10 to 15 seconds of slow, dark footage, then encode it with the same three commands
(replace `-framerate 30 -i frames/f%04d.jpg` with `-i clip.mp4 -t 12 -vf scale=1280:720`)
and overwrite the files in `assets/video/`. Keep the 720p MP4 under about 2 MB.

The page loads the 480p file on phones, and no video at all when the visitor has
reduced motion or Data Saver on.
