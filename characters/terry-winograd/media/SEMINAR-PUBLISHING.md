# Publishing a seminar talk, all the way: Will Wright's 1996 talk as the high bar

How a recorded talk from the Stanford HCI seminar (CS547) goes from a tape in Stanford's archive to
a page you can read, watch, quote, annotate and play along with, and how that page keeps improving
for years. [SeminarSpace](CS547-CRAFTSPACE.md) holds every talk; this is what one talk becomes when
it gets the full treatment. Written by Don Hopkins as the plan.

The first one, and the high bar for the rest, is
[Will Wright](../../will-wright/)'s talk of 26 April 1996,
[Interfacing to Microworlds](https://hci.stanford.edu/seminar/speaker.php?date=1996-04-26): about
simulations, keeping up the illusion for players while letting learners "open the hood" of the
model, the year before SimCity 3000 and the years before The Sims.

## Copies, and where they are

Videos disappear. The Cambridge PIXIE film's digitized copies did, and survive only because Don had
kept them and put them on YouTube. So every recording is copied, and its metadata in git says where
it comes from and where its copies are ([seminar-videos.py](seminar-videos.py),
`seminar/videos/<druid>.yml`):

- **sources**: where it comes from, here the Stanford Digital Repository: its page, its file, its
  size and its terms;
- **mirrors**: its copies, YouTube first, then ours on the server's data volume, each with its
  URL, whether it was there when last checked, and when;
- **captions**: the transcript, kept in git, where it came from (YouTube's automatic transcript, to
  start), and whether a person has proofread it.

`seminar-videos.py check` checks every source and mirror and updates the metadata. A correction to a
transcript goes into git, is checked and pushed like any change, and then goes out to every mirror,
YouTube first. `seminar-videos.py kit` writes the title and description for each video still to go
up on YouTube ([seminar/youtube-kit.md](seminar/youtube-kit.md)), with full attribution.

## The ladder

Each rung is useful by itself, and each is a change in git that people can review.

1. **Published, with attribution.** The video on YouTube, crediting the speaker, the seminar, Terry
   Winograd, and Stanford University Archives (SC1217), under the terms the archive gives (its
   scans are open for non-commercial use with attribution). YouTube makes an automatic transcript.
2. **The transcript, by hand.** The automatic transcript corrected by people who know the subject,
   names and terms right, and synchronized to the video: every line knows its time, so a click on
   a line plays from there, and the video highlights the line it's on.
3. **A review.** A written account of the talk: what it said, what was happening in the industry
   that week, what came of it. Not written once: revised over the years as hindsight changes what
   matters, each revision a diff with its author and date.
4. **Illustrated.** Frames from the video in the article where they belong, the slides and the
   demos; quotations from the transcript, each linked to its moment in the video.
5. **Layers.** Parallel renderings of the same talk, side by side: the video, the transcript, the
   review, the slides, and annotations by different people, each a layer you can show or hide, all
   in step.
6. **Synchronized with other videos.** The same people in other talks, the products they demoed,
   the interviews from that year, cued to the moments they connect to.
7. **Synchronized with simulations.** Above all, the simulations the talk is about, running live
   beside it: when Will shows SimCity, SimCity is running in the page, in step.

## Simulations you can play along with

The simulations in the Machine Room record their inputs: every tool used, every key, every click,
as an event script. So a person running a simulation, explaining it as they go, can be recorded as
a video and an event script together, and the page plays both:

- the video, and the event script playing into a real simulator beside it, in step;
- **pause** the video and the simulation pauses; **fast forward** and **rewind** both together;
- **branch the universe here**: take over at any moment and play on from it yourself, the video
  paused at the point you left it ([tangent runs](../../../packages/cabinet/KORZ-NES.md) are the
  same idea inside one machine);
- and later, if what you did is worth keeping, **make a pull request** to merge your branch back:
  your event script, your notes, your clip.

## Review, like code

Everything on the page is files in git: the transcript, its timings, the review, the annotations,
the event scripts. So it's improved the way open source code is. Peers review changes, suggest
changes, and the maintainers accept your pull request and merge it into main. The page always
says who wrote what, and when, and the history is all there to read.

## What's built, and what's next

- SeminarSpace: every talk, 1990 to now, its abstract, bio, video where there is one, and its tape
  ([seminarspace.py](seminarspace.py)).
- Event scripts that replay into simulators: the Machine Room's snapshots and demos on the NES and
  other machines record and replay their inputs exactly.
- Will's 1996 talk is already past the first rung: Stanford has scanned it
  ([yj113jt5999](https://purl.stanford.edu/yj113jt5999)), and it's on YouTube
  ([nsxoZXaYJSk](https://www.youtube.com/watch?v=nsxoZXaYJSk)), with Don's transcript corrected by
  hand and his article illustrated with frames from it
  ([sources](../../will-wright/sources/1996-04-26-winograd-interfacing-to-microworlds/README.md)).
  Next: the transcript in sync with the video, layers, and the simulations running beside it.
