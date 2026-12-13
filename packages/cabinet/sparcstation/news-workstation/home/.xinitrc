#!/bin/sh
# The NeWS workstation's OpenWindows session: the Open Window Manager in the server, with
# TNT 3.0.2 tab windows, or olwm when WINDOWMANAGER is olwm (openwin-olwm). The session lasts as
# long as the console jet.

if [ -f $HOME/.Xdefaults ]; then
    xrdb $HOME/.Xdefaults
else
    xrdb $OPENWINHOME/lib/Xdefaults
fi
c=`xrdb -query | awk '$1 == "OpenWindows.WorkspaceColor:" { print $2 }'`
[ -n "$c" ] && xsetroot -solid "$c"

$OPENWINHOME/lib/openwin-sys

[ -z "$NOSUNVIEW" -o "$NOSUNVIEW" -ne 1 ] && eval `svenv -env`

if [ "$WINDOWMANAGER" = olwm ]; then
    $OPENWINHOME/bin/olwm &
else
    # Its listener keeps the connection, so psh does not return. It frames what is already mapped.
    psh /usr/local/news/owm.ps &
    sleep 20
    # The pie menu on the background (rootmenu.ps).
    psh /usr/local/news/rootmenu.ps > $HOME/rootmenu.log 2>&1
    # Rooms and the panner, the Virtual Universe window (vwm.ps). Like owm.ps it keeps running.
    psh /usr/local/news/vwm.ps > $HOME/vwm.log 2>&1 &
fi

# The cursor moves a pixel for a pixel, so the page's pointer lands where the browser's is.
xset m 1 1
# A room trusts its machines, as a 1993 lab did: any of them may open windows here, as another
# machine's SimCity does when its Add Player... names this display.
xhost + > /dev/null

$HOME/.openwin-init
# The console jet at the top of the screen and the shell jet under it (tilejets.ps), once both
# are up. In ( ), so it is not the console jet's child, which would take it for its shell.
(psh /usr/local/news/tilejets.ps > $HOME/tilejets.log 2>&1 &)
exec $OPENWINHOME/demo/jet -C -r 4 -c 108
