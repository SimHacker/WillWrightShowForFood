Don's NeWS workstation: tumtum
==============================

SunOS 4.1.4 on a SPARCstation 2 with 64 MB. Two screens: a bwtwo,
monochrome, the console (SBus slot 1), and a cgthree, 8-bit color (slot 2).
Two disks: the system (sd0) and the source disk (sd1), mounted on /src when
it is there. root and don have no password. L1-A (Stop and A) goes back to
the boot PROM.


Starting a window system, from the console
------------------------------------------

  openwin -dev /dev/cgthree0       OpenWindows 3 on the color screen,
                                   windows framed by owm.ps with TNT tab
                                   windows (plain openwin uses the console
                                   screen)
  openwin-olwm -dev /dev/cgthree0  the same with olwm, Open Look's window
                                   manager
  news11                           the NeWS 1.1 server, with OpenWindows not
                                   running, on the console screen;
                                   news11 -dev /dev/cgthree0 for the color
                                   one. Pie menus and tab windows (~/.NeWS)
  goodnews                         GoodNeWS 1.2 on NeWS 1.1, like news11:
                                   goodnews -dev /dev/cgthree0 for the
                                   color screen. Its root menu is on the
                                   right button

Under owm:
  - The right button on the background is the root pie menu, read from
    ~/.openwin-menu (olwm's syntax). Workspace > Reload Menu reads it again.
  - The Virtual Universe window, bottom right, has rooms and a desktop twice
    the screen each way. A room button shows or hides the windows in that
    room; drag the outline in its map to pan, or a window in the map to move
    it. The pie's Workspace > Rooms does the same, and shows or hides the
    window.
  - Drag a window's tab or header with the left button to move it; the
    right button there is the window's menu.

What the servers print goes to ~/openwin.log and ~/news11.log, and to ttya
(the page's Serial port A). The root menu and the rooms write ~/rootmenu.log
and ~/vwm.log.


Programs (in a jet, under OpenWindows; most are in the root pie too)
--------------------------------------------------------------------

  simcity &          SimCity, HyperLook Edition (DUX, 1992)
  simcity -s Tokyo & a scenario: Bern Boston Rio_de_Janeiro Detroit
                     San_Francisco Dullsville Tokyo Hamburg
  simcity-x11 &      SimCity for X11 version 5.0: Multi Player SimCity for
                     X11 (DUX, 1994), built from source here. Its
                     "Add Player..." takes an X display: :0 for a second
                     player on this screen, m1:0 for another machine of
                     yours, player1:0 for another player's
  simcity-sound      on the machine Add Player... named: SimCity's sound
                     server on its display, so that player hears their
                     sounds; run it before joining
  hyperlook &        the HyperLook 1.5 runtime
  cam &              Don's Cellular Automata Machine for HyperLook, with the
                     Lava Lamp
  maker &            FrameMaker 2.1.1 for OPEN LOOK; try
                     /home/framemaker/docs/Demo.doc
  virtuoso &         Altsys Virtuoso 1.0; drawings in /usr/virtuoso/SampleArt
  netscape1 &        Netscape Navigator 1.0 (1994)
  netscape &         Netscape Navigator 4.61 (1999)
  mosaic &           NCSA Mosaic 2.7b4 (1996)
  nemacs file &      NeMACS: UniPress Emacs 2.20 with Don's NeWS driver, in
                     its own windows, under OpenWindows or news11 (the root
                     pie's NeMACS opens this file)
  emacs18 file &     GNU Emacs 18.57 with Don's TNT interface (1991)
  lemacs file &      Lucid Emacs 19.9 (Lucid, 1994): menubar, scrollbars,
                     mouse; the Emacs pie of the root menu has all three
  self               Self 4.0 (Sun Labs, 1995); run it in a jet
  psiber             PSIBER, the CyberSpace Deck of March 1990, under news11
                     (also the PSIBER item on its root pie); click one corner
                     of its window, then the other; in color on the cgthree
                     (news11 -dev /dev/cgthree0)
  gcc, g++, gmake    gcc 2.7.2.3, libg++ 2.7.2 and GNU make 3.79.1, built here

The HyperLook SimCity's patched binary needs no key; DUX's own is kept beside
it as sim.dux. SimCity for X11 5.0 has no key at all. simcity-keygen type host
name email prints a key for SimCity's later Unix versions:
  simcity-keygen 1 ss1 "Don Hopkins" don@donhopkins.com
                                                  gives AUEUAFTT8P


Where things are
----------------

  /home/SimCity               SimCity, HyperLook Edition (Resources/sim,
                              patched)
  /home/HyperLook1.5-runtime  HyperLook 1.5, $HLHOME
  /home/SimCity-X11           SimCity for X11 version 5.0; DUX's 2.11 and
                              2.17 are in /src/simcity/x11
  /home/framemaker            FrameMaker 2.1.1
  /usr/virtuoso               Virtuoso 1.0
  /usr/netscape1, /usr/netscape, /usr/mosaic
                              the web browsers
  /usr/local/hyperlook-stacks HyperLook stacks: CAM, Happy, HyperLook-Clocks,
                              Flowers
  /usr/local/news             TNT 3.0.2 pie menus and tab windows, owm.ps
                              (the window manager), vwm.ps (rooms),
                              rootmenu.ps, the NeWS eyes
  /usr/local/goodnews         GoodNeWS 1.2
  /usr/local/hypernews        HyperNeWS 1.4, for OpenWindows 2.0 (not tried)
  /usr/local/pdb              PdB 2.1.1 (not tried)
  /usr/local/psiber           PSIBER for NeWS 1.1 (litecyber.ps, March 1990)
  /usr/local/news11           tabwin.ps, NeWS 1.1's tab windows
  /usr/local/ties             HyperTIES (its Forth parts need a SPARC Forth)
  /usr/local/self-4.0         Self 4.0
  /usr/NeWS                   the NeWS 1.1 runtime
  /usr/openwin                OpenWindows 3.0; /usr/openwin2 is 2.0 (not
                              tried)
  /usr/local/bin/date         prints the year's two digits right past 1999
  /src                        sources: NeMACS, NeWS 1.1 (without Sun's
                              server), hyperlook, PieMenus, psiber, the NeWS
                              tape, ties, simcity, gnu, self-4.0
