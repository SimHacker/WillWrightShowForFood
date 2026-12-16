# HILO

A number guessing game for the PDP-7 teletype, written for the cabinet
in 2026. It is not a period program. It exists to exercise the KSR-33
the way a 1960s program would, and as a test of the keyboard and
teleprinter that SYMELEC, the light pen test and DUEL do not give.

    HILO, FOR THE PDP-7 TELETYPE.
    I THINK OF A NUMBER FROM 0 TO 99. YOU GUESS IT.
    PRESS RETURN TO START.
    I AM THINKING OF A NUMBER.
    YOUR GUESS? 50
    LOWER THAN 50.
    YOUR GUESS? 25
    RIGHT. GUESSES: 2

- `hilo.s`: the program, DEC PDP-7 assembler syntax, start at 100.

It polls: KSF/KRB read a key, TLS/TSF print one, no interrupts. It is
half duplex like SYMELEC: the teletype prints what is typed, so HILO
never echoes, and after Return it prints only the line feed. Letters in
a number are skipped and an empty line asks again. The number is a
counter, 0 to 99, that runs while HILO waits for a key, so the
operator's timing picks it.

Strings use `text "..."`, a cabinet extension to the DEC dialect of
`src/asm.ts`: one word per character, the KSR-33 code with the eighth
bit set.

**Challenge: Mind Reader** (Don, 16 December 2026). Guess the number on
the first try, four games in a row. The way to do it is to look: the
Memory panel's symbol list goes to `SECRET`, which `game` sets from
`seed` when each game begins and which stays put while you type. The
panel shows it in octal (`000041`), and HILO wants decimal (33);
EXPLAIN says a variable's value in decimal. The page's Play node states
the challenge, lists the steps under How (the second has a "Show me"
that opens Memory at `SECRET`), and counts the streak from
HILO's finishes (`hiloFinished`); a game that takes two guesses, a
reboot, or another program starts the count over. Done is kept in the
browser (`challenges-done`, `apps/ties/src/lib/challenges.svelte.js`).
The program names its challenge in `cabinet-programs.js`, so other
programs can have their own.

`src/hilo.ts` assembles and boots it and has the scripted demo, an
operator who halves the range. `src/hilo.test.ts` plays games against
the cabinet's Teletype device.

↑ [cabinet README](../../README.md)
