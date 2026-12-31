# Go live: streaming a machine page to YouTube and Twitch

A plan, not yet built. It is for Don, who will stream the Machine Room, and for whoever builds
it. A "Go live" button on any machine page streams that browser tab to YouTube, Twitch or both
at once. The stream carries the emulator's screen and the page around it, the page's sound, and
Don's microphone mixed in, so a show can be done from the page alone.

Until it is built, OBS does all of this: capture the browser window, add the microphone as a
second audio source, and stream.

## What goes out

- **Picture:** the whole tab. The machine's screen is a canvas, but pie menus, the outline and
  the screen angel's panels are page elements outside it. A stream of the canvas alone would
  miss the pie menus, which are much of what a show demonstrates.
- **Page sound:** everything the tab plays. That means the emulators' speakers, the dance music
  and the teletype sounds.
- **Microphone:** Don's voice, mixed with the page's sound at levels he sets.
- **Not in the first version:** a camera, and overlays such as captions or a chat box.

## How it works

1. **Capture the tab.** `getDisplayMedia` with `preferCurrentTab: true` asks once per session
   and returns the tab's video and its audio. `suppressLocalAudioPlayback: false` keeps the
   sound playing in Don's headphones.
2. **Capture the microphone.** `getUserMedia({ audio })` with echo cancellation, noise
   suppression and automatic gain on by default. Each can be turned off for a good microphone.
3. **Mix.** A Web Audio graph takes both sources, each through its own gain, into one
   `MediaStreamAudioDestinationNode`. Its track and the tab's video track make the outgoing
   stream.
4. **Send.** WebRTC to our relay, by WHIP (RFC 9725): the page posts its offer over HTTPS and
   gets an answer. The relay is on ebike-safari-1, behind Caddy.
5. **Restream.** The relay passes the stream on to each destination over RTMPS, with that
   platform's stream key.

## The relay

MediaMTX takes WHIP in on one path per stream. It is a single Go binary, so it runs beside
Caddy on the VM, and Caddy gives it HTTPS at a path such as `hyperties.org/live/`.

When a stream starts, MediaMTX runs ffmpeg (its `runOnReady` hook), and ffmpeg encodes it
again on the server. The browser sends whatever WebRTC codec it encodes best (VP8, VP9 or
H.264, with Opus audio). ffmpeg makes H.264 and AAC at each platform's settings, pushing one
copy to YouTube and one to Twitch with the `tee` muxer. A destination that is not configured is
skipped.

Encoding on the server keeps the browser's work light, which matters beside a busy emulator. It
also fixes what the platforms are strict about: a steady bitrate, a keyframe every two seconds,
a constant frame rate, and 48 kHz stereo. The cost is CPU on the VM. x264 at `veryfast` needs
about two cores for 720p30 and three or four for 1080p30; measure on ebike-safari-1 before
offering 1080p.

Twitch is said to take WHIP directly, but the only source found is a Dolby.io guide, not
Twitch's own documentation. No source says YouTube does. RTMPS from the relay works for both,
so the plan does not depend on either.

## Keys and who may go live

- **Stream keys stay on the server,** in an environment file on the VM, outside git. They never
  reach the browser.
- **Publishing needs a token.** The relay accepts WHIP only with a bearer token that Don types
  into the page once; the page keeps it in this browser. Anyone else's press of Go live is
  refused with a plain message.
- **Destinations:** the relay's config names them (YouTube, Twitch, others with an RTMP URL). The
  page shows which are on and lets Don turn each off for a given stream.

## On the page

- **The button:** "Go live" in each machine page's toolbar, in the same group as the sound
  controls, and as an item in the base pie. While live it shows a red dot and the time on air,
  and reads "End stream".
- **Its panel, in the outline:**
  - The destinations, each with a switch.
  - The microphone: a device picker, a level meter, a gain slider, mute, and push to talk.
  - The page sound: a level meter and a gain slider.
  - "Duck the page under my voice": the page sound drops while Don talks. Off by default.
  - The picture: 720p or 1080p, at 30 fps.
  - How the stream is doing: bitrate, dropped frames, and the relay's own report.
- **Before going live:** a test that sends ten seconds to the relay only and plays them back, so
  the levels can be checked without anyone watching.

## Things to test early

- **Speech:** the screen angel and the teletype talk through `speechSynthesis`, which the
  operating system may play outside the tab. If tab capture misses it, those voices go through
  Web Audio instead, or into the mix from an audio loopback device.
- **Echo:** with speakers, the microphone hears the page twice. Headphones are the plain answer;
  echo cancellation helps with the rest.
- **Browsers:** Chrome and Edge capture tab audio. Firefox and Safari capture the picture
  but not the tab's sound, so the panel says so and offers the microphone only.
- **Load:** the SPARCstation and the PDP-10 use much of a core. The browser's WebRTC encode is
  cheaper than a broadcast encode, since the server does that, but check that the machine keeps
  its speed while live.
- **The VM:** watch its CPU while it encodes, and while the sites it serves are busy.
- **Pointer lock:** a captured tab still shows the cursor; check that the machine's own pointer
  shows when the screen has the pointer locked.

## Steps

1. **Relay:** MediaMTX and ffmpeg on the VM, the Caddy route, the token, one destination, and
   the encode settings. Test with OBS publishing by WHIP, before any page code exists, and
   measure the VM's CPU at 720p and 1080p.
2. **Page, picture and microphone:** capture, mix, WHIP to the relay, the button and the
   destinations. Stream a PDP-10 page to an unlisted YouTube stream.
3. **Panel:** the meters, gains, push to talk, ducking, the test send and the stream's health.
4. **Every machine:** the button on every machine page, through the toolbar's shared controls,
   as the reset item is shared through the base pie.
5. **Later:** a camera picture in a corner, captions, and recording the stream to a file at the
   same time.

## Sources

The WHIP standard, RFC 9725:

https://www.rfc-editor.org/rfc/rfc9725

Twitch's WHIP ingest, as described by Dolby.io:

https://dev.to/dolbyio/how-to-broadcast-a-webrtc-stream-to-twitch-7fa

MediaMTX, the relay:

https://github.com/bluenviron/mediamtx

A "Go live" button publishing to MediaMTX by WHIP:

https://dev.to/masonwritescode/ship-a-go-live-button-browser-whip-publishing-with-mediamtx-no-sdks-4kfp

## Panels as cameras

On the Korz machines the screen angel keeps a program's own views current beside the screen: for
NES SimCity the overview maps, the graphs and the evaluation, drawn from RAM or taken from a capture
machine (packages/cabinet/KORZ-NES.md). Each of those is a canvas, so each is a camera:

- **One stream of a layout.** The person opens the panels they want as windows and arranges them;
  the page composites the arrangement into one canvas, and that is the stream's picture, with the
  mic mixed in as above.
- **Many small cameras.** Each panel can go out as a video track of its own, over WebRTC or as its
  own ffmpeg input on the VM, so a remote viewer picks which panels to watch and arranges them on
  their side.

