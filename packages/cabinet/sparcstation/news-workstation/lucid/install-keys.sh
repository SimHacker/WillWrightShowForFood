#!/bin/sh
# /home/lucid/install-keys.sh: puts Lucid license keys into the installed Lucid C 3.1,
# Lucid C++ 3.1p1 and Energize 2.5, then starts Energize's servers and tries the compilers.
# Run it as root on the NeWS workstation, in /home/lucid:  sh install-keys.sh
# (README.txt beside it says what the keys are.)
#
# For each product it asks for the key Lucid gave, the expiration date (DD-mon-YY), and for
# the compilers the site name the key was issued to. A key is 20 hex digits; Lucid read out
# 24 over the phone, the last 4 a check digit for the installer, and this takes either and
# keeps the first 20. A blank key leaves that product's license as it is. The license files
# it writes are kept beside the old ones as license.dat.before-keys.
PATH=/usr/bin:/usr/ucb:/bin:/usr/etc; export PATH
C=/usr/local/lucid/lucid-c-sun4-3.1
CPP=/usr/local/lucid/lucid-c-sun4-3.1p1
EZ=/home/lucid/energize
LM=$EZ/flexlm/etc/license.dat
HOSTID=`hostid`
HOST=`hostname`

ask() {	# ask "question" default: the answer in $answer
	echo -n "$1 [$2]: "
	read answer
	if [ -z "$answer" ]; then answer=$2; fi
}

key20() {	# the first 20 hex digits of $answer, in $key; empty if it is not a key
	a=`echo "$answer" | tr '[A-Z]' '[a-z]'`
	n=`echo -n "$a" | wc -c | tr -d ' '`
	hex=`expr "$a" : '[0-9a-f]*'`
	key=
	if [ $hex -ge 20 ] && { [ $n = 20 ] || [ $n = 24 ]; }; then
		key=`expr "$a" : '\(....................\)'`
	fi
}

save() {	# save file: keep the old license beside it once
	if [ -f "$1" -a ! -f "$1.before-keys" ]; then cp "$1" "$1.before-keys"; fi
	chmod u+w "$1" `dirname "$1"` 2>/dev/null
}

echo "Lucid license keys for $HOST, host ID $HOSTID."
echo

# Lucid C and C++: one FEATURE line each, no license server, any host.
for p in "lucid-c $C Lucid-C-3.1" "lucid-c++ $CPP Lucid-C++-3.1p1"; do
	set $p
	echo "$3 ($2)"
	ask "  key, 20 or 24 hex digits, blank to leave it" ""
	if [ -z "$answer" ]; then echo "  left as it is"; echo; continue; fi
	key20
	if [ -z "$key" ]; then echo "  not a key: $answer"; echo; continue; fi
	ask "  expiration date, DD-mon-YY" "1-jan-96"; exp=$answer
	ask "  site name the key was issued to" "Lucid Inc."; site=$answer
	save $2/lib/license.dat
	echo "FEATURE $1 none 3.999 $exp 0 $key \"$site\" any" > $2/lib/license.dat
	chmod 444 $2/lib/license.dat
	cat $2/lib/license.dat
	echo
done

# Energize: lmgrd with Lucid's daemon lucidd, this machine the server. Energize's own lcc
# (lcc/lib/license.dat links to this file) takes the compiler key as its lucid-c++ feature.
echo "Energize 2.5 ($EZ)"
ask "  Energize key, 20 or 24 hex digits, blank to leave it" ""
if [ -n "$answer" ]; then
	key20; ezkey=$key
	if [ -z "$ezkey" ]; then echo "  not a key: $answer"; exit 1; fi
	ask "  expiration date, DD-mon-YY" "31-dec-94"; ezexp=$answer
	ask "  number of users" "1"; ezusers=$answer
	ask "  host ID the key was issued for" "$HOSTID"; ezhost=$answer
	ask "  Energize's compiler key, 20 or 24 hex digits" ""
	key20; lcckey=$key
	if [ -z "$lcckey" ]; then echo "  not a key: $answer"; exit 1; fi
	if [ "$ezhost" != "$HOSTID" ]; then
		echo "  NOTE: this machine's host ID is $HOSTID; lucidd will refuse a key for $ezhost"
		echo "  until the machine's IDPROM says $ezhost (README.txt, The host ID)."
	fi
	save $LM
	{
		echo "SERVER $HOST $ezhost 1787"
		echo "DAEMON lucidd $EZ/flexlm/etc/lucidd"
		echo "FEATURE Energize lucidd 2.999 $ezexp $ezusers $ezkey \"\""
		echo "FEATURE lucid-c++ lucidd 3.999 $ezexp 0 $lcckey \"$ezhost\" ANY"
	} > $LM
	chmod 444 $LM
	cat $LM
	echo
	echo "Starting ObjectStore's servers and the license manager ..."
	OS_ROOTDIR=$EZ/ostore; export OS_ROOTDIR
	$OS_ROOTDIR/etc/start_servers
	$EZ/flexlm/etc/stop_lm > /dev/null 2>&1
	$EZ/flexlm/etc/start_lm
	sleep 10
	$EZ/flexlm/bin/lmstat -a -c $LM
fi
echo

# Try each compiler on hello world.
cd /tmp
for d in $C $CPP $EZ/lcc; do
	echo "$d/lcc:"
	rm -f /tmp/lucid-hello
	if $d/lcc -o /tmp/lucid-hello $C/config/hello.c && /tmp/lucid-hello; then
		echo "  works"
	else
		echo "  did not compile"
	fi
done
echo
echo "To start Energize: $EZ/bin/start_energize -defaults"
echo "To start its servers at boot, add $EZ/ostore/install/server.rc.local and"
echo "$EZ/flexlm/etc/start_lm to /etc/rc.local."
