# DAMN playback sample

Open **Manage Addons → Run a playback check**. Play the silent three-second MP4,
look for motion and an advancing timestamp, and close the player. No addon
requests, account access, or saved-setting changes are expected. This diagnostic
only proves the browser can play this same-origin H.264 sample; it does not
verify any external provider or stream format.

The file is generated from FFmpeg's synthetic test pattern. No third-party
footage or audio is included. Generate it locally from the client folder:

```sh
ffmpeg -f lavfi -i testsrc2=size=192x108:rate=12 -t 3 \
  -c:v libx264 -pix_fmt yuv420p -crf 38 -movflags +faststart -an public/playback-sample.mp4
```
