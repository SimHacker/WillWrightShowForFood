# The NeWS workstation: root's and don's .cshrc.
umask 022
setenv OPENWINHOME /usr/openwin
setenv HLHOME /home/HyperLook1.5-runtime
# NeWS 1.1's bin comes after OpenWindows': both have a psh.
set path=(/usr/openwin/bin /usr/openwin/demo /usr/local/bin $HLHOME/bin /bin /usr/bin /usr/ucb /etc /usr/etc /usr/NeWS/bin .)
setenv LD_LIBRARY_PATH /usr/openwin/lib
setenv HELPPATH /usr/openwin/lib/locale:/usr/openwin/lib/help
setenv MANPATH /usr/man:/usr/openwin/share/man:/usr/NeWS/man:$HLHOME/man
if ( $?prompt ) then
	set history=32
	# What the servers print goes to the screen, to ~/openwin.log or ~/news11.log, and to ttya,
	# which the page shows as Serial port A.
	alias openwin '/usr/openwin/bin/openwin \!* |& tee ~/openwin.log /dev/ttya'
endif
setenv PRESENTATION /usr/local/lib/emacs/emacs.ps
# NeWS clients connect to NEWSSERVER, "decimal-address.port;hostname": NeWS 1.1's library takes
# only a number, so newsserverstr looks localhost up. NeMACS opens NeWS windows only when it is set.
if (! $?NEWSSERVER) setenv NEWSSERVER `/usr/openwin/bin/newsserverstr localhost 2000`
