# The NeWS workstation: root's and don's .cshrc.
umask 022
setenv OPENWINHOME /usr/openwin
setenv HLHOME /home/HyperLook1.5-runtime
set path=(/usr/openwin/bin /usr/local/bin $HLHOME/bin /bin /usr/bin /usr/ucb /etc /usr/etc .)
if ( $?prompt ) then
	set history=32
endif
setenv MANPATH /usr/man:/usr/openwin/share/man:$HLHOME/man
setenv PRESENTATION /usr/local/lib/emacs/emacs.ps
# NeWS clients connect to NEWSSERVER, "decimal-address.port;hostname": NeWS 1.1's library takes
# only a number, so newsserverstr looks localhost up. NeMACS opens NeWS windows only when it is set.
if (! $?NEWSSERVER) setenv NEWSSERVER `/usr/openwin/bin/newsserverstr localhost 2000`
