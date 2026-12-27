# HyperLook's keys and buttons, from a browser

HyperLook Funtime and SimCity's interface are driven by a Sun Type 5 keyboard and a three-button
mouse. A person at a browser has a Mac, Windows or Linux keyboard, and a mouse, a trackpad or a
touch screen. This is what HyperLook needs, what each host can give, and the bindings that join
them. It builds on the input stack that the SPARCstation page already has
([INPUT-PROFILES.md](../../../INPUT-PROFILES.md)): layers of options in
[input/layers/sun.yml](../../../input/layers/sun.yml) and
[input/layers/host.yml](../../../input/layers/host.yml), resolved per entry, which turn host keys,
chords and buttons into the Sun's.

Emacs (NeMACS) has a layer of its own and is not covered here. The bindings below try not to
fight it, and stop where they would.

## What HyperLook uses

Read from the sources (`funtime/HyperLook/src/HyperLook/`) and the manual
([manuals/hyperlook-manual/](manuals/hyperlook-manual/)).

**The left function keys and Help** (`tntcanvas.ps`). Each reaches the object under the pointer
or holding the focus as a message:

| Sun key | Message | What HyperLook does |
|---|---|---|
| Help | `OnHelp` | the object's help text in the Help stack, or its parent's, up to the stack's |
| Props (L3) | `OnProps` | the selected object's property sheet, in edit mode |
| Copy (L6), Cut (L10), Paste (L8) | `OnCopy`, `OnCut`, `OnPaste` | the clipboard, for the focus or the selection |
| Undo (L4), Again (L2) | `OnUndo`, `OnAgain` | |
| Front (L5), Open (L7), Find (L9) | `OnFront`, `OnOpen`, `OnFind` | |
| Stop (L1) | | the abort key, as everywhere on a Sun |

**Meta, the diamond key, with a letter**: the menus' accelerators (`menu.ps`, and the editor's
menus as the manual pictures them). Meta-E is edit mode, both ways: "A quick way to enter and
exit edit mode is by typing Meta-E." The browse menu's Look items are Meta-H (Home card), Meta-N
(next) and Meta-P (previous). Edit has Meta-A (select all), Meta-X, Meta-C and Meta-V (cut, copy
and paste), and Meta-D (duplicate). Card Info is Meta-R and Background Info is Meta-U.
HyperDraw's menus add Meta-F (to front), Meta-B (to back), Meta-G (group), Meta-U (ungroup),
Meta-S (solid group), Meta-I, Meta-O and Meta-N (zoom), Meta-M (center), Meta-T (import), Meta-W
(save), Meta-Z (undo), Meta-L (open) and the rest.

**The right keypad**: R8, R10, R12 and R14 (the arrows) move the selection, and in edit mode
nudge objects. R7 goes to the home card, R9 to the previous card, R15 to the next and R13 to the
last (`StackFrame.class`). The editor's make-over puts these on pies, by direction, with pull-out slices
that preview their result on the stack ([EDITOR.md](EDITOR.md), section 7a), so the keypad
becomes one way among several.

**Control in text fields**, Emacs-like (`Field.class`). ^A or ^S goes to the start, ^E or ^Z to
the end, ^B and ^F left and right, and ^R and ^G back and on a word. ^D deletes right, ^H and DEL
delete left, ^W deletes a word back, ^U deletes to the start, ^K to the end, and **^C deletes
everything**. Tab and ^T go to the next field; Return, Line Feed and Escape run the field's
action.

**The three buttons**, SELECT, ADJUST and MENU. Left selects and runs. The right button is the
stack's menu (pies in Funtime's TNT). In edit mode the middle button adds an object to the
selection or takes it out. With a drag in edit mode, Control constrains the movement and Meta
slows the mouse ("tiptoe"). Double-clicking a selected object opens its property sheet.

## What a browser can get, by host

A page sees a key only if the system and the browser let it through. What gets through:

| | Mac | Windows | Linux |
|---|---|---|---|
| Shift | yes | yes | yes |
| Control | yes, but the system keeps ^arrows and ^Space | yes | yes |
| Option / Alt | yes, and it composes characters (the page reads the key, not the character) | yes, but Alt-F4, Alt-Tab and Alt-Space are the system's; Chrome's Alt-F and Alt-E menus can be held back | yes; the desktop may keep Alt with a drag to move windows (KDE, Xfce) |
| Command / Windows / Super | Command with most letters, but **never** Command-Q, W, T, N, Tab, Space, H or M; while Command is down, macOS sends no key-up for the other key | **no**: the Windows key and its chords are the system's (Windows-E opens the Explorer) | rarely: the desktop keeps Super |
| Function keys | F1 to F12 are brightness and media unless Fn is held or the setting says | F1 to F12, but F11 and F12 are the browser's | as Windows |
| Escape | yes, but it also ends full screen and pointer lock | as Mac | as Mac |
| Insert, Help, Pause | a Mac has none (old extended keyboards had Help) | Insert, Pause, Scroll Lock; Print Screen only on its key-up | as Windows |
| Home, End, Page Up and Down, arrows | yes, Fn with the arrows on a laptop | yes | yes |
| Context menu key | none | yes | yes |
| Ctrl-W, T, N, Tab | close, open and switch tabs: never | never | never |

In full screen, Chrome's Keyboard Lock (`navigator.keyboard.lock`) passes most of the browser's
own shortcuts to the page, Command-W and Control-W among them, and Escape only when held. It is
not in Firefox or Safari.

**Mice**: a Mac trackpad has one button, a two-finger click for the right, and no middle. Most
PC mice have three (the wheel pressed) and many have back and forward buttons. Linux pastes the
primary selection on a middle click unless the page holds it back.

**Shift keys to use.** The Sun's Meta comes from Option on the Mac and Alt on Windows and Linux,
which every host gives. Command is free on the Mac for chords, and Control on Windows and Linux,
but only where HyperLook doesn't need Control itself. The Windows key and Super can't be used.

## Commands, not keys

Each thing a person does in HyperLook is a **command** with a name: `help`, `props`, `copy`,
`cut`, `paste`, `undo`, `again`, `front`, `open`, `find`, `stop`, `edit-mode`, `select-all`,
`home-card`, `next-card`, `previous-card`, `last-card`, `nudge-up` and so on, and the buttons'
`select`, `adjust` and `menu`. A command says what it sends to the Sun: a key (Help, Props), a
Meta chord (Meta-E) or a button. Bindings are from anything a host can give to a command: a key,
a chord, a button with modifiers, a wheel turn, a side button, a pie item on the page, a button
in the key bar. A person can rebind any of them in the Input panel. The layers give defaults, and
suites of them for the common cases:

- **keyboard suites**: Mac, Windows and Linux;
- **pointer suites**: three-button mouse with a wheel, two-button mouse, one-button mouse or Mac
  trackpad, touch screen, mice with side buttons.

The layer names commands, so one binding works in OpenWindows, TNT, HyperLook and SimCity
alike, and a program's layer can claim a key back (NeMACS takes every Control chord).

**Help without moving the pointer.** A command from the keyboard, a chord or a page pie goes to
where the Sun's pointer is, with no on-screen keyboard to reach and no pointer lock to leave:
the page's `keys-at-anchor` option already sends a page key to the place the pointer last
rested. So Command-/ on a Mac shows help for the button under the pointer at once.

## The defaults

What the page does now is marked *built*; the rest is proposed.

| Command | Mac | Windows and Linux | Notes |
|---|---|---|---|
| Meta (◆) | Option *built* | Alt *built* | so every Meta accelerator works as HyperLook documents it |
| edit-mode | Option-E *built*, Command-E *built* | Alt-E *built* | Meta-E, both ways |
| help | Command-/ *built* | F1 *built* | F1 is Help on Windows; HyperLook doesn't use the Sun's F keys |
| props | Command-I *built* | Alt-Enter *built* | Get Info on the Mac, Properties on Windows |
| copy, cut, paste | Command-C, X, V *built* | Control-C, X, V *built* | the Sun's keys, not Meta chords, so they work in OPEN LOOK too |
| undo, again | Command-Z, Shift-Command-Z *built* | Control-Z, Control-Y *built* | |
| find | Command-F *built* | Control-F *built* | |
| select-all | Command-A *built* | Control-A *built* | Meta-A |
| stop | Command-. *built* | Control-. *built* | Command-period is the Mac's own Stop |
| front, open | the key bar and the pie | the same | no host convention to borrow |
| cards and nudging | Home, End, Page Up and Down *built*, arrows | the same | the keypad's R7, R13, R9 and R15 (below); the arrows the Type 5's |
| adjust (middle) | Command-click *built* | the middle button; Control-click on a two-button mouse | |
| next and previous card | side buttons | side buttons | where the mouse has them |

**The cost on Windows and Linux.** Control-C, X, V, Z, A and F as the clipboard keys take those
letters away from HyperLook's text fields, whose ^C deletes everything and ^Z, ^A and ^F move.
That is the right trade for a person from Windows, and the other Control keys of the fields stay
as they are. Turning `edit-keys` off in the Input panel gives them back. NeMACS's layer keeps
them off.

**The wheel.** NeWS in OpenWindows 3 has no wheel event. Funtime is plain PostScript that can be
changed, so the page can send a wheel turn to HyperLook as an event at the pointer, and
HyperLook's scrollbars, lists and text objects can answer it, through an `OnWheel` sent to the
object under the pointer. Without that, the wheel does nothing in HyperLook, or turns into the
arrow keys for the focused list.

**Pies on the page and stacks off the screen.** The page's own pie menus, on a key or a button
beside the screen, can offer HyperLook's commands (Help, Props, Edit Mode, Copy, Paste) as items,
sent to where the Sun's pointer rests. Later, HyperLook stacks can be shown in the page beside the
Sun's screen, a palette or the Warehouse as a panel, drawn by the Sun and used from the page.

## Where it stands (27 December 2026)

The HyperLook layer in [input/layers/sun.yml](../../../input/layers/sun.yml) has the defaults
above, and the Funtime entries use it (HyperLook Funtime names `hyperlook`, and SimCity's layer
extends it). Its tests are in [src/input/input.test.ts](../../../src/input/input.test.ts). The
mapper sends a chord as several Sun keys when it names them with `+`, so Command-E is Meta-E.

**Card keys.** The host's Home, Page Up, End and Page Down are sent as the keypad's 7, 9, 1 and
3, which NeWS calls R7, R9, R13 and R15: HyperLook's home, previous, last and next card. The
Type 5's own keys of those names don't reach HyperLook as R keys, since HyperLook was written for
the Type 4, which had none ([probe-funtime-keypad.yml](../../recipes/news-workstation/probe-funtime-keypad.yml)
turns HyperLookInfo's cards with them; [probe-funtime-keys.yml](../../recipes/news-workstation/probe-funtime-keys.yml)
shows the Type 5's own doing nothing). The arrows, for nudging and moving the selection, are
still the Type 5's arrows: to try in edit mode.

Still to do: trying it all on a real Mac, Windows PC and Linux machine, since headless Chrome
sends key-ups that macOS doesn't (INPUT-PROFILES.md, "Checked, and not"); then the wheel in
Funtime, the commands in the page's pies, and the Input panel's rebinding.
