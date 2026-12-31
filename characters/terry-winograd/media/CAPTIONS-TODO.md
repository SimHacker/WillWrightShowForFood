# TODO: captions in git, pushed to every mirror, YouTube first

**Status: TODO** (Don, 31 December 2026). The next step after [copies](SEMINAR-PUBLISHING.md#copies-and-where-they-are):
every seminar video's transcript kept in git, proofread there like code, and sent out to every
copy of the video, YouTube first.

## Why

YouTube makes an automatic transcript of every video it holds, for free, and Whisper and Apple's
speech to text make others on our own machines. Each is a good start and often wrong, and wrong in
different places: names, product names, jargon, and anyone who isn't speaking straight into the
microphone. A transcript corrected by people who know the subject is the base of everything else
on the [ladder](SEMINAR-PUBLISHING.md#the-ladder): quotations linked to their moment, the review,
the illustrations, the synchronized simulations. And it should live in one place, git, and go out
from there, not be fixed in YouTube's editor and lost.

## The steps

1. **Get several transcripts, independently.** Each video is transcribed more than one way, into
   `seminar/captions/<druid>/`:
   - **YouTube's** automatic captions, for every video with a YouTube mirror
     (`yt-dlp --write-auto-subs --sub-format vtt --skip-download URL`);
   - **Whisper**, run locally on our copy of the video, with word timings;
   - **Apple's** on-device speech to text in the latest macOS (SpeechAnalyzer), which is very good.

   Start with the two already on YouTube: Will Wright, 1996 (nsxoZXaYJSk), and James Gosling, 1995.
   Each draft is kept as it came, with where it came from, so a later, better recognizer can be added
   and compared.
2. **Triangulate.** The model lines the drafts up by time. Where they agree, that's the text. Where
   they disagree, it resolves what it can from the talk's glossary, the abstract, the slides, the
   speaker's other talks and what it knows of the subject, and marks each choice it made; where it
   can't tell, it **asks for help**: the clip, the readings, and the question, left for a person.
3. **Make it readable.** YouTube's automatic captions repeat each line as it scrolls; collapse them
   into clean cues, one sentence or phrase each, with their times. Keep a plain-text rendering
   beside the VTT, a paragraph per topic, for reading and for diffs.
4. **Proofread, by pull request.** Corrections are commits: a person fixes names and terms, marks
   who's speaking, splits and joins cues, and opens a pull request; peers review it. A glossary per
   talk (people, products, places) helps the next person and the model; the questions the model
   left are answered here, and a person always checks its choices.
5. **Synchronize.** Check the timings against the video, especially after edits; the page plays
   the video and highlights the cue it's on, and a click on a cue plays from there.
6. **Push to the mirrors, YouTube first.** Upload the corrected track to YouTube as the video's
   caption (YouTube Data API `captions.insert` or `captions.update`, with Don's account), then to
   our own copy as a `<track>` beside `seminar-video/<druid>.mp4`, and to any other mirror that
   takes captions. Record in the metadata which revision each mirror has.
7. **Check.** `seminar-videos.py check` compares each mirror's captions with git's and reports
   what's behind.

## In the metadata

```yaml
captions:
  file: seminar/captions/yj113jt5999.vtt   # the truth, in git
  text: seminar/captions/yj113jt5999.txt   # readable, for diffs
  drafts:                                  # each recognizer's transcript, kept as it came
    - { from: youtube-auto, file: seminar/captions/yj113jt5999/youtube.vtt }
    - { from: whisper, model: large-v3, file: seminar/captions/yj113jt5999/whisper.vtt }
    - { from: apple-speechanalyzer, file: seminar/captions/yj113jt5999/apple.vtt }
  questions: seminar/captions/yj113jt5999/questions.md   # where the drafts disagree and the model couldn't tell
  proofread: false                         # true once a person has been through it
  by: []                                   # who has proofread it
  pushed:                                  # which revision each mirror has
    youtube: null
    hyperties: null
```

## Then

The same for every video in SeminarSpace that gets a YouTube mirror, starting with the 15 scans
in the [YouTube kit](seminar/youtube-kit.md), and for the Machine Room's other videos: the PIXIE
film, the demos. And the same pattern for any CraftSpace collection with audio or video: the
[craftspace skill](https://github.com/SimHacker/moollm/tree/main/skills/craftspace) declares
captions with sources and mirrors.
