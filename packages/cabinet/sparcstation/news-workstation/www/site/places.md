# Where things are

Two disks: the system (sd0) and the source disk (sd1), mounted on `/src` when it is
there. Three screens: a bwtwo, monochrome, the console; and two cgthrees, 8-bit color,
`/dev/cgthree0` and `/dev/cgthree1`. root and don have no password.

| Directory | What is in it |
|---|---|
| `/home/SimCity` | SimCity, HyperLook Edition |
| `/home/HyperLook1.5-runtime` | HyperLook 1.5, `$HLHOME` |
| `/home/SimCity-X11` | Multi Player SimCity for X11 2.17 |
| `/home/framemaker` | FrameMaker 2.1.1 |
| `/usr/virtuoso` | Virtuoso 1.0 |
| `/usr/netscape1`, `/usr/netscape`, `/usr/mosaic` | the web browsers |
| `/usr/local/apache` | Apache 1.3.42: `conf/httpd.conf`, `htdocs` (this site), `logs` |
| `/usr/local/src/apache_1.3.42` | Apache's source, and `make-apache.sh`, which built it |
| `/usr/local/hyperlook-stacks` | HyperLook stacks: CAM, Happy, HyperLook-Clocks, Flowers |
| `/usr/local/news` | TNT 3.0.2 pie menus and tab windows, owm.ps, vwm.ps, rootmenu.ps, the NeWS eyes |
| `/usr/local/goodnews` | GoodNeWS 1.2 |
| `/usr/local/hypernews` | HyperNeWS 1.4, for OpenWindows 2.0 |
| `/usr/local/pdb` | PdB 2.1.1 |
| `/usr/local/psiber` | PSIBER for NeWS 1.1 |
| `/usr/local/ties` | HyperTIES |
| `/usr/local/self-4.0` | Self 4.0 |
| `/usr/NeWS` | the NeWS 1.1 runtime |
| `/usr/openwin` | OpenWindows 3.0 |
| `/src` | sources: NeMACS, NeWS 1.1, hyperlook, PieMenus, psiber, the NeWS tape, ties, simcity, gnu, self-4.0 |

## Logs

What the servers print goes to `~/openwin.log` and `~/news11.log`, and to ttya, the
page's Serial port A. The root menu and the rooms write `~/rootmenu.log` and
`~/vwm.log`. Apache writes `/usr/local/apache/logs/access_log` and `error_log`.
