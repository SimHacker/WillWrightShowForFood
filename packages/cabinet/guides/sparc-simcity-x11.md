# Multi Player SimCity for X11

SimCity for X11, version 2.17, DUX Software, 1994: Will Wright's SimCity with a multi-player interface Don Hopkins designed and built in Tcl/Tk, the game that grew into SimCityNet. It runs here on the NeWS workstation, a SPARCstation 2 with 64 MB, under OpenWindows 3 with olwm, Open Look's window manager, on the cgthree. The page opens with the game started: the chooser, the controls, the overall map and the About notice.

Click the screen first. The Sun cursor follows yours over it; **Pointer lock** under the screen keeps the pointer in it, and Escape lets go. The first click opens the speaker; the game plays its sounds through `/dev/audio`.

## Playing

In the **SimCity Chooser**, **New City** makes a new map, **Load City** opens one from `/home/SimCity-X11/cities`, and each picture starts one of the eight scenarios, from Dullsville 1900 to Detroit 1972. Pick a game level and **Use This Map**. The editors have pie menus.

## Several players

Every window belongs to a player on an X display. **Add Player...** takes a display name: `unix:0` opens a second player's windows on this same screen. Players on other machines (`host:0`) need the emulator's network, which is still to come. The **Talk** line at the bottom of SimCity Controls is how players speak to each other, and there are voting dialogs for decisions the group makes.

## The machine

`simcity-x11` in a shell starts the game again, from `/home/SimCity-X11`. `openwin-olwm -dev /dev/cgthree0` is how this session was started: OpenWindows with olwm in place of the workstation's own window manager.

**L1-A** aborts to the boot PROM.
