#!/bin/sh
# Run on the NeWS workstation as root, after build.sh lucid:
# machine.sh 'sh /home/lucid/make-energize.sh'.
# Installs Energize 2.5 (Lucid, 1994) from the demo CD's kit in /home/lucid/cd/Energize2.5_SunOS/prod
# into /home/lucid/energize, as its README says: install_unbundled, run as root from a copy of the
# kit's four files, given the kit's energize.tar.Z. Its first screens ask only where to install;
# it then unpacks the filesets and runs install/install to configure them. The license (FlexLM,
# the lucidd daemon) and the ObjectStore database are set up afterwards.
PATH=/usr/bin:/usr/ucb:/bin:/usr/etc; export PATH
K=/home/lucid/kit
L=/home/lucid/make-energize.log
rm -rf $K /home/lucid/energize
mkdir -p $K /home/lucid/energize
cd /home/lucid/cd/Energize2.5_SunOS/prod
cp energize.info filelist install_unbundled $K
cd $K
# The answers, in order, each screen ending with a return: welcome; where; ObjectStore: make a
# new one; its database and cache directories, the defaults (in the install directory); the
# license server, this machine and its hostid; the license's expiration date, users, and the
# Energize and compiler keys (which must differ); the summary. Without keys it is given placeholder keys ending
# in xxxx, the installer's own override for a key it cannot check, which writes them into
# FlexLM's license.dat as they are; lucidd, Energize's license daemon, checks them when
# Energize starts. Any screen that asks again gets x, eXit, so the install stops instead of
# going round.
# -i names the info file, which it otherwise takes from the archive's path up to its first
# dot (the CD's folder is Energize2.5_SunOS); -n writes the screens one after another.
sh ./install_unbundled -i $K/energize.info -n /home/lucid/cd/Energize2.5_SunOS/prod/energize.tar.Z > $L 2>&1 <<ANSWERS

/home/lucid/energize

no






31-dec-99
1
00000000000000000000xxxx
11111111111111111111xxxx


x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
x
ANSWERS
echo "energize: install_unbundled exit $?"
tail -60 $L
echo ---- /tmp/energize.log
tail -40 /tmp/energize.log
cp /tmp/energize.log /home/lucid/energize.log 2>/dev/null
ls -l /home/lucid/energize
df /home
echo "MACHINE BUILD DONE"
