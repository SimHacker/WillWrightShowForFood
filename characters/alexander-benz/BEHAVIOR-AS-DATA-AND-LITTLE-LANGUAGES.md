# Behavior as data, and little languages

*An open topic for Alexander and Don. Written by Don, 9 December 2026. Answer here, by message, or
on the show. [All topics](README.md#topics-to-talk-about)*

## Where this started

In 2013, when you were starting to program, we talked by chat about how to write programs that are
mostly data. Those lessons are the foundation of everything in
[plug-in objects compiled to Korz](PLUG-IN-OBJECTS-IN-PLAIN-LANGUAGE-COMPILED-TO-KORZ.md), so here
they are again, with what they mean for Goodies.

## The lessons

- **Push behavior into data.** Instead of writing a lot of special-purpose code, put behavior in
  JSON structures that configure and control a small amount of general code. Then you change how
  the program works by changing data, not code.
- **JSON is Lisp.** JSON has the same structure as Lisp s-expressions, plus dictionaries, so you can
  define a domain-specific language in JSON and write JavaScript to interpret it.
  [The Little Lisper](https://mitpress.mit.edu/9780262560382/the-little-lisper/) teaches the idea
  better than anything. My copy still has a peanut butter and jelly stain from where it tells you to
  take a break and make a sandwich.
- **Code is data.** In PostScript, code is just an array of things to do, so the visual editor I
  wrote for it, [PSIBER](https://medium.com/@donhopkins/the-shape-of-psiber-space-october-1989-6bcdf7a3a1f5)
  ([demo video](https://www.donhopkins.com/home/movies/PSIBERDemo.mov)), edits code and data the
  same way.
- **Rules are a language.** OPS5 is a rule system implemented in Lisp. A rule says "when these
  things are true, do this", and the engine finds which rules match. My example from an AI class
  was [crack-ollie.ops5](https://www.donhopkins.com/home/code/crack-ollie.ops5.txt), an expert
  system for whistleblowing on Oliver North.
- **A game can be nothing but rules.** I played [HAUNT](https://laird.engin.umich.edu/haunt/) on
  CMU's PDP-10: a haunted-house adventure John Laird wrote around 1979 in OPS4, the rule language
  before OPS5. It greeted you with "You are playing on one of the world's largest production
  systems," and at about 1,500 rules it was the first rule system over a thousand. A life sim built
  on a Korz engine is in the same tradition: the behavior is a pile of rules anyone can add to, and
  the engine decides which one applies
  ([how the two compare](https://github.com/SimHacker/moollm/blob/main/designs/korz/case-life-sims.md#haunts-tradition)).

## What I'd tell you now: YAML Jazz

I've changed my mind about one thing since 2013. Now that LLMs can read our files, YAML beats JSON
for many uses, because it has comments, and comments mean everything to everyone. A comment tells
a person why a number is what it is, tells the LLM what the number means, and costs the program
nothing. MOOLLM calls this [YAML Jazz](https://github.com/SimHacker/moollm/tree/main/skills/yaml-jazz):
the YAML is sheet music, the LLM is the musician, and the comments are where the meaning lives.

```yaml
hunger: 3      # getting peckish; she skipped lunch to finish the garden
promise:
  to: tomas
  about: rita
  days_left: 2 # he made it to day five, and he knows Ada is counting
```

The program reads the numbers. A person, or an LLM writing a Goodie's journal, reads the comments
too. The adventure compiler turns the plain-language parts into code where it can and leaves the
rest as jazz ([the comparison with JavaScript](https://github.com/SimHacker/moollm/blob/main/skills/yaml-jazz/YAML-VS-JAVASCRIPT.md)).

## Why it matters for Goodies

A life sim is full of rules: when a spouse sees a flirt turned down, feel more secure; when a promise
is broken and found out, lose trust. Written as data, a rule can be read, tuned, tested in the
simulation lab, and extended by modders. The graduated keys in the adventure compiler become a
little language of their own, the verbs and conditions of Goodhaven, run without an LLM.

## The videos I owe you

In 2013 I promised to record videos explaining this stuff, and I never did. The Repo Show is a good
way to finally make good on that: an episode where we take one Goodies system and turn it into data
together, on camera.

## Questions for Alexander

- Which Goodies systems are data now, and which are code?
- Would an inspector that shows a Goodie's mind as editable data help, next to the thought bubbles
  and the journal?

↑ [Alexander Benz](README.md) · [invitation](invitation.md) · [ideas](ideas.md)
