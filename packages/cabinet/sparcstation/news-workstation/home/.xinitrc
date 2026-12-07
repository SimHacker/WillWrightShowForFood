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
fi

$HOME/.openwin-init
exec $OPENWINHOME/demo/jet -C -r 4 -c 108
