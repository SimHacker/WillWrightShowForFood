# SimCity, HyperLook Edition

Unix SimCity, HyperLook Edition 1.0, DUX Software, 1992, on the NeWS workstation under OpenWindows 3 and the Open Window Manager. It is installed under `/home/SimCity`, with the HyperLook 1.5 runtime beside it, and `simcity &` in a shell starts it. It is for one player. The page opens with it running: the Welcome window and the scenario chooser. HyperLook was started first, by itself (`hyperlook &`, then Done on its licence window), so its own window is open at the top right, with Tools, Draw, Open and Exit, and its status window at the bottom right. HyperLook as it shipped opened its window at the bottom left, where SimCity's scenario chooser covers it; the runtime on this disk opens it at the top right (`build.sh hyperlook`), for every user.

Click the screen first. The first click opens the speaker. The game writes its sound to `/dev/audio`, and the page plays it.

## The license

`Resources/sim` is patched to need no key, so the game is not in demo mode and can save a city. DUX's own binary is `Resources/sim.dux`. `simcity-keygen` on the same machine makes the keys DUX's later Unix versions read (the workstation's guide has how).

## The pointer

The Sun cursor goes where yours is over the screen. **Pointer lock** under the screen keeps the pointer in it, and Escape lets go; with "A click locks the pointer" checked, a click on the screen locks it. HyperLook is Open Look, and it sets the cursor position. When it does, the **Pointer lock** button lights up for a few seconds and your next move brings the cursor back. With the lock on, the pointer stays in the screen and the jump stays.

**L1-A** aborts to the boot PROM.

## Keys and buttons on your computer

HyperLook was made for a Sun keyboard and a three-button mouse. How to reach its Meta key, Help,
Props, Copy and Paste, and its middle button, from [a Mac](sparc-hyperlook/mac.md),
[Windows](sparc-hyperlook/windows.md) or [Linux](sparc-hyperlook/linux.md).

## Source

- [SimHacker/micropolis](https://github.com/SimHacker/micropolis): SimCity's simulator, the C code this edition shares with SimCity for X11, released under the GPL as Micropolis. HyperLook's own source and this edition's PostScript interface are not public.
- [SimHacker/PieMenus, NeWS](https://github.com/SimHacker/PieMenus/tree/master/NeWS): Don's NeWS code, from the same years.
