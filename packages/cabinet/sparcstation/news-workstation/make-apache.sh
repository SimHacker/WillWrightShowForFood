#!/bin/sh
# Builds Apache 1.3.42 on the machine, as root:
# machine.sh 'sh /usr/local/src/apache_1.3.42/make-apache.sh'. build.sh apache puts the source
# there. gcc 2.7.2.3 and GNU make are make-tools.sh's, in /usr/local/bin; Apache's Configure
# knows SunOS 4. It installs in /usr/local/apache, and rc.local starts its httpd; build.sh www
# sets httpd.conf and puts the site in. The log stays beside the build.
cd /usr/local/src/apache_1.3.42
PATH=/usr/local/bin:/usr/bin:/bin:/usr/ucb:/usr/etc; export PATH
CC=gcc; export CC
sh ./configure --prefix=/usr/local/apache > make.log 2>&1
echo "apache: configure exit $?"
gmake >> make.log 2>&1
echo "apache: make exit $?"
gmake install >> make.log 2>&1
echo "apache: install exit $?"
tail -30 make.log
ls -l /usr/local/apache/bin/httpd
/usr/local/apache/bin/httpd -v
chown -R don.staff /usr/local/src/apache_1.3.42
echo "MACHINE BUILD DONE"
