#!/bin/sh
# funtime-soak: open every HyperLook system and misc stack in turn, a few seconds each, then say
# whether HyperLook's PostScript Error stack came up on the way. probe-funtime-soak.yml runs it on
# the workstation after Funtime's HyperLook has started, and pictures the screen at the end. Each
# step and the verdict go to HyperLook's status window (ShowStatus), which stays in view at the
# right of the screen, as well as to the terminal. Leaves out the stacks that need a caller (Confirm, Input,
# Message), the introduction, and ExitHyperLook, which would end the session.
HLHOME=${HLHOME-/home/HyperLook-Funtime}; export HLHOME
STACKS="system SystemStatus SystemProps Warehouse StackMgr ResourceMgr Clipboard ColorPallet
HyperDraw Help DocBrowser OpenStack SaveStack OpenFile SaveFile OpenDir Untitled
Notepad Clocks ButtonIdeas HyperLookInfo TuringInfo UserRequest PrinterQueue"
LOG=/tmp/funtime-soak.log
: > $LOG
n=0
for s in $STACKS; do
	n=`expr $n + 1`
	echo "funtime-soak: $n $s" | tee -a $LOG
	echo "(soak $n of 24: $s) ShowStatus" | $HLHOME/bin/hlpsh
	# In the background, so a stack that waits for a caller cannot stop the others; after a
	# few seconds the soak goes on, and says which ones had not finished.
	( $HLHOME/bin/showstack $s >> $LOG 2>&1; echo "funtime-soak: $s shown" >> $LOG ) &
	sleep 5
done
sleep 10
for s in $STACKS; do
	grep "funtime-soak: $s shown" $LOG > /dev/null || echo "funtime-soak: $s did not finish showing" | tee -a $LOG
done
$HLHOME/bin/hlpsh << 'PS'
(PostScriptError) FindStack dup null eq { pop false } { /Showing? get } ifelse
{ (soak: a PostScript error came up) } { (soak: 24 stacks, no PostScript errors) } ifelse
dup ShowStatus (funtime-%\n) sprintf print
PS
