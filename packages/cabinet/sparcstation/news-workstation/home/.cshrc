# The NeWS workstation: root's and don's .cshrc.
umask 022
# Where things are: OpenWindows 3 (X11/NeWS), NeWS 1.1, HyperLook. openwin sets the OpenWindows
# ones again, the same, without doubling a path.
setenv OPENWINHOME /usr/openwin
setenv NEWSHOME /usr/NeWS
setenv HLHOME /home/HyperLook1.5-runtime
# NeWS 1.1's bin comes after OpenWindows': both have a psh.
set path=(/usr/openwin/bin /usr/openwin/demo /usr/local/bin $HLHOME/bin /bin /usr/bin /usr/ucb /etc /usr/etc /usr/NeWS/bin .)
# Under GoodNeWS (bin/goodnews sets GNHOME), its programs and NeWS 1.1's come first. The block
# form, not one line: csh expands every variable on an if's line before it tests, so a one-line
# if says "GNHOME: Undefined variable" in every shell where GNHOME isn't set.
if ( $?GNHOME ) then
	set path=($GNHOME/bin /usr/NeWS/bin $path)
endif
setenv LD_LIBRARY_PATH /usr/openwin/lib
setenv FONTPATH /usr/openwin/lib/fonts
setenv HELPPATH /usr/openwin/lib/locale:/usr/openwin/lib/help
setenv XFILESEARCHPATH '/usr/openwin/lib/%T/%N%S'
setenv MANPATH /usr/man:/usr/openwin/share/man:/usr/NeWS/man:$HLHOME/man
if ( $?prompt ) then
	set history=32
	# What the servers print goes to the screen, to ~/openwin.log or ~/news11.log, and to ttya,
	# which the page shows as Serial port A. With no magic cookie (-noauth), the server lets in
	# NeWS 1.1 clients, whose libcps sends none (NeMACS): with one, it takes a client's first two
	# tokens for it. .xinitrc's xhost + lets every host in anyway.
	alias openwin '/usr/openwin/bin/openwin -noauth \!* |& tee ~/openwin.log /dev/ttya'
endif
# Where clients connect, set here so every program is told: X clients to DISPLAY, the server on
# this machine; NeWS clients (psh, NeMACS, HyperLook, PSIBER) to NEWSSERVER,
# "decimal-address.port;hostname", port 2000, which OpenWindows and news11 both listen on. NeWS
# 1.1's library takes only the number, so newsserverstr looks localhost up. A value given from
# outside stays.
if (! $?DISPLAY) setenv DISPLAY :0
if (! $?NEWSSERVER) setenv NEWSSERVER `/usr/openwin/bin/newsserverstr localhost 2000`
# NeMACS's NeWS driver, loaded into the server it connects to (NeWS 1.1's; see nemacs).
setenv PRESENTATION /usr/local/lib/emacs/emacs.ps
