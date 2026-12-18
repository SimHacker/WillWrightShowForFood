\ WATCH: one PDP-7 watching another run. The telemeter, device 53, runs
\ a second machine and says what it executes (src/plugins/telemeter.ts).
\ Forth draws a map of that machine's core on the 340, a palace of
\ rooms, and puts a point where each instruction it is told of lives.
\ The points are a ring of the last 256, so code that runs all the
\ time is struck by the beam on every pass, in many of its cells, and
\ glows; code that ran once shows for a moment and fades.
\ Needs turtle.fs and code.fs.
\
\   WATCH       draw the palace and watch until a key is typed
\   n RATE      the watched machine's cycles for 64 of ours: 64 is in
\               step, 1 is 64 times slower, 0 holds it still
\   n EVERY     tell of one instruction in n
\   WRITES      tell of writes to core as well    CODE-ONLY  stop that
\   a HITS      how many times address a has run
\
\ The palace is the telemeter's table: the number of rooms, then for
\ each its x and y (the top left cell), cells across, rows, and its
\ name in two words of 342 codes. A sample is a room and an offset in
\ it, with the sign bit set for a write.

octal
705301 iot-skip  w-sample?    \ WSF ( -- flag ) one is waiting
705312 iot-read  w-sample     \ WRS ( -- sample ) the oldest, dropped
705304 iot-write w-rate!      \ WLR ( n -- )
705321 iot-skip  w-running?   \ WSR ( -- flag ) it has not halted
705324 iot-pulse w-rewind     \ WRW ( -- ) the table from its start
705332 iot-read  w-table      \ WRT ( -- word ) the table's next word
705344 iot-write w-addr!      \ WLA ( addr -- )
705352 iot-read  w-count      \ WRC ( -- n ) that address's count
705364 iot-write w-mode!      \ WLM ( mode -- )

\ The 340.
700601 iot-skip  dsp-stopped? \ IDSI ( -- flag ) at the end of its list
700604 iot-write dsp-start    \ IDLA ( addr -- ) run the list at addr
decimal

: rate ( n -- ) w-rate! ;
: hits ( addr -- n ) w-addr! w-count ;
variable w-bits   variable w-n
: mode! ( -- ) w-n @ 4 * w-bits @ + w-mode! ;
: every ( n -- ) w-n !  mode! ;
: writes ( -- ) 3 w-bits !  mode! ;
: code-only ( -- ) 1 w-bits !  mode! ;
1 w-bits !  16 w-n !

\ Drawing in screen coordinates with the turtle's vector words. JUMP
\ puts the beam anywhere in four words: out of vector mode, a point,
\ and back.
variable bx   variable by
: (go) ( x y bright -- )
  pen !  2dup by @ - swap bx @ - swap vec  by ! bx ! ;
: beam ( x y -- ) 0 (go) ;
: line ( x y -- ) -1 (go) ;
: jump ( x y -- )
  2dup by ! bx !
  131072 dl,  8192 dl,  swap 8192 + dl,  98304 + dl, ;

\ A room: its outline, three units outside its cells, then its name
\ above the top left corner in the 342's small letters. Its place and
\ width are kept for PLOT.
7 constant pitch
create rx 32 allot   create ry 32 allot   create rc 32 allot
variable nrooms   variable ri   variable cx   variable cy   variable rh
: room ( i -- )
  ri !  w-table cx !  w-table cy !  w-table ri @ rc + !
  w-table pitch * rh !
  cx @ ri @ rx + !  cy @ ri @ ry + !
  cx @ 3 - cy @ 3 + jump
  cx @ 123 + cy @ 3 + line
  cx @ 123 + cy @ 3 + rh @ - line
  cx @ 3 - cy @ 3 + rh @ - line
  cx @ 3 - cy @ 3 + line
  cx @ 3 - cy @ 7 + beam
  131072 dl,  28736 dl,  w-table dl,  w-table dl,  36928 dl, ;

\ The ring: 256 points after the rooms, an x word and a y word each,
\ always in the list. An empty one is at the corner, unlit. The last
\ y word leaves point mode, for the stop after it.
256 constant slots
variable ring   variable slot
: slot-y ( i -- base ) slots 1- = if 65536 else 73728 then ;
: ring-clear ( -- )
  slots 0 do
    8192 ring @ i 2 * + !   i slot-y ring @ i 2 * + 1+ !
  loop  0 slot ! ;

: build ( -- )
  0 display !
  12367 dlist !  8192 dlist 1+ !  98304 dlist 2 + !
  131072 dlist 3 + !  1024 dlist 4 + !
  dlist 3 + dl> !  0 bx !  0 by !
  w-rewind  w-table nrooms !
  nrooms @ 0 do i room loop
  131072 dl,  8271 dl,
  dl> @ ring !  ring-clear
  1024 ring @ slots 2 * + !
  -1 display ! ;

\ PLOT ( sample -- )  the sample's cell: across by the offset's
\ remainder, down by its quotient, from the room's corner. It takes
\ the ring's oldest slot. 1024 lights the point.
: plot ( sample -- )
  dup 0< if 131071 and then
  dup 4095 and  swap 4096 / 31 and ri !
  dup ri @ rc + @ mod pitch * ri @ rx + @ +  8192 +
  swap ri @ rc + @ / pitch * ri @ ry + @ swap -
  slot @ slot-y + 1024 +
  ring @ slot @ 2 * + 1+ !
  ring @ slot @ 2 * + !
  slot @ 1+ slots mod slot ! ;

: refresh ( -- ) dsp-stopped? if dlist dsp-start then ;
: watch ( -- )
  build  mode!
  begin
    refresh
    16 0 do w-sample? if w-sample plot then loop
    key?
  until key drop ;
