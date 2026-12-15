#!/bin/sh
# Builds TinyMUD 1.5.5 and LambdaMOO 1.8.1 on the machine, as root:
# machine.sh 'sh /usr/local/src/make-muds.sh'. build.sh muds puts their sources in /usr/local/src.
# gcc 2.7.2.3 and GNU make are make-tools.sh's, in /usr/local/bin. Each game goes in /home/mud,
# don's, with its databases: TinyMUD starts from small.db, the core of the original TinyMUD
# universe, as tinymud.db, and the MOO from LambdaCore. A database already there is kept. Then
# /usr/local/bin/muds starts both, and the ports are checked. The logs stay beside the builds.
PATH=/usr/local/bin:/usr/bin:/bin:/usr/ucb:/usr/etc; export PATH
M=/home/mud
mkdir -p $M/tinymud $M/moo

cd /usr/local/src/tinymud-1.5.5
gmake netmud CC=gcc > make.log 2>&1
echo "tinymud: make exit $?"
tail -20 make.log
if [ -f netmud ]; then
	cp netmud help.txt connect.txt small.db minimal.db tinybase.db $M/tinymud/
	[ -f $M/tinymud/tinymud.db ] || cp small.db $M/tinymud/tinymud.db
fi

cd /usr/local/src/MOO-1.8.1
CC=gcc; export CC
sh ./configure > make.log 2>&1
echo "moo: configure exit $?"
gmake >> make.log 2>&1
echo "moo: make exit $?"
tail -30 make.log
if [ -f moo ]; then
	cp moo restart Minimal.db LambdaCore-25Dec95.db ProgrammersManual.txt $M/moo/
	[ -f $M/moo/LambdaCore.db ] || cp LambdaCore.db $M/moo/
fi

chown -R don.staff /usr/local/src/tinymud-1.5.5 /usr/local/src/MOO-1.8.1 $M
ls -l $M/tinymud $M/moo
/usr/local/bin/muds
sleep 90
ps axww | egrep 'netmud|moo -l' | grep -v egrep
netstat -an | egrep '\.(4201|7777) .*LISTEN'
tail -5 $M/tinymud/tinymud.log $M/moo/LambdaCore.log
echo "MACHINE BUILD DONE"
