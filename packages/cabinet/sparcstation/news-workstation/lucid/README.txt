Lucid on this machine
=====================

Everything here comes from the Lucid Demo Pack CD of 16 February 1994, which
jwz put on the Internet Archive:
  https://archive.org/details/lucid_demo_pack_cdrom
How it was put here, and what is still to do, is in the README.md of
packages/cabinet/sparcstation/news-workstation/lucid in
  https://github.com/SimHacker/WillWrightShowForFood

What is installed
-----------------

  Lucid Emacs 19.9    /usr/local/lib/lemacs-19.9; runs, needs no key:
                      lemacs file &   (or Lucid Emacs 19 in the root pie's
                      Emacs pie)
  Lucid C 3.1         /usr/local/lucid/lucid-c-sun4-3.1; lucid-c
  Lucid C++ 3.1p1     /usr/local/lucid/lucid-c-sun4-3.1p1; lcc (C too)
  Energize 2.5        /home/lucid/energize, with ObjectStore 2.0.1, FlexLM
                      2.4c, and its own Lucid Emacs and lcc
  Manuals             /usr/local/lucid/docs, /home/lucid/cd/Energize2.5_SunOS
  The CD's files      /home/lucid/cd: README, PASSWORD_REQUEST, the kits,
                      the Energize video demos

The compilers and Energize are installed with placeholder keys. They stop at
Lucid's license check until real keys go in:
  lcc license manager: bad date in license file

Lucid Common Lisp 4.1.1, LEP and XLT are on the CD only for Solaris 2.

With a key
----------

In a jet term (root has no password):

  su
  cd /home/lucid
  sh install-keys.sh

It asks for each product's key, expiration date, and site name or host ID,
writes the license files, starts ObjectStore's servers and the license
manager, and tries each compiler on hello world. A blank key leaves that
product alone. Then:

  /home/lucid/energize/bin/start_energize -defaults

The license files
-----------------

Lucid used FLEXlm 2.4c (Highland Software). A key is 20 hex digits made from
the feature, version, expiration date, user count and host ID. Lucid gave the
30-day trial password over the phone as 24 digits: the key and a 4-digit
check the installer uses to catch typing errors.

Lucid C and C++, one line each, no server, any host:
  /usr/local/lucid/lucid-c-sun4-3.1/lib/license.dat
  /usr/local/lucid/lucid-c-sun4-3.1p1/lib/license.dat
    FEATURE lucid-c none 3.999 <expires> 0 <key> "<site>" any

Energize, served by lmgrd and Lucid's daemon lucidd:
  /home/lucid/energize/flexlm/etc/license.dat
    SERVER tumtum 55000001 1787
    DAEMON lucidd /home/lucid/energize/flexlm/etc/lucidd
    FEATURE Energize lucidd 2.999 <expires> <users> <key> ""
    FEATURE lucid-c++ lucidd 3.999 <expires> 0 <key> "55000001" ANY

The Energize kit came with Lucid's own keys for the compilers, for any host,
which expired on 1 January 1996 (energize/lcc.new/lib/license.dat in the
kit):
  FEATURE lucid-c++ none 3.999 1-jan-96 0 FBA6B00165374C14AE66 "Lucid Inc." ANY
  FEATURE lucid-c none 3.999 1-jan-96 0 DB6600D1B80AAD6C6CC6 "Lucid Inc." ANY

ObjectStore needs no key from you: its server password came in the kit and
is in /home/lucid/energize/ostore/etc/tumtum_server_password.

The host ID
-----------

hostid says 55000001, and the Ethernet address is 8:0:20:0:0:1. Both come
from the IDPROM in the NVRAM chip, which in the Machine Room is a file, so
every copy of this machine has them. An Energize key issued for another host
ID works here once the IDPROM holds that ID.

Who holds what
--------------

Lucid, Inc. closed in 1994. Lucid Common Lisp went to Harlequin in 1995, and
LispWorks Ltd sells it now as Liquid Common Lisp. Who owns Energize and the
compilers is not on record. Lucid Emacs is GPL and went on as XEmacs.
