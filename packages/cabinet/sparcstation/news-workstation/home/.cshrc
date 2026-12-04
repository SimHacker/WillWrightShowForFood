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
