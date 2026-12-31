# vc64web: VirtualC64 in the browser

The Machine Room's Commodore 64 is **VirtualC64**, Dirk W. Hoffmann's cycle-exact C64 emulator
(https://dirkwhoffmann.github.io/virtualc64/), as **vc64web**, its WebAssembly port by mithrendal
(https://vc64web.github.io/, source https://github.com/vc64web/virtualc64web). Both are free
software under the GNU General Public License, version 3 or later (LICENSE.txt).

This folder is vc64web's built site as published at https://github.com/vc64web/vc64web.github.io,
commit e16fe4c9c9fc9475e2776f7ee2619c25816398d4 (24 December 2026, VirtualC64 core 5.1.3, from
virtualc64web commit a30ec2c767953653f33cbcc8873d9f02e2f888d1), unchanged. Only its doc/ folder
and source maps are left out. Its source is at the links above.

The Machine Room adds one file, roms/commodore.zip: Commodore's own ROMs for the C64 and its
1541 disk drive, as the VICE emulator ships them (https://vice-emu.sourceforge.io/,
https://github.com/VICE-Team/svn-mirror, vice/data/C64 and vice/data/DRIVES):

| File | Chip | SHA-1 |
| --- | --- | --- |
| kernal-901227-03.bin | KERNAL, revision 3 | 1d503e56df85a62fee696e7618dc5b4e781df1bb |
| basic-901226-01.bin | BASIC V2 | 79015323128650c742a3694c9429aa91f355905e |
| chargen-901225-01.bin | character generator | adc7c31e18c7c7413d54802ef2f4193da14711aa |
| dos1541-325302-01+901229-05.bin | 1541 drive DOS | ab16f56989b27d89babe5f89c5a8cb3da71a82f0 |

The page that runs it is apps/ties/src/lib/machines/C64Machine.svelte (apps/ties/C64.md).
