/ HILO, a number guessing game for the PDP-7 teletype. Written in 2026
/ for the cabinet, not a period program; it is here to exercise the
/ KSR-33 the way a 1960s program would. Start at 100.
/
/ Polled, no interrupts: KSF/KRB read a key, TLS/TSF print one. Numbers
/ come in through READLN (../lib/readln.s, assembled after this tape),
/ which echoes, so the teletype runs full duplex, and erases with
/ backspace. The number is 0 to 99, taken from a counter that runs
/ while the program waits for a key, so the operator's timing is the
/ random number generator. getc is where that counter runs, and READLN
/ calls it.
/
/ Four games in a row won on the first guess means someone is reading
/ core from outside. HILO is not what it seems: it tells the User so,
/ and prints the four secrets as a continuation, a clue the player
/ keeps for a goal elsewhere (VIRTUAL-NETWORK.md, The map of goals).
/ Each player's is their own.
/
/ text "..." is a cabinet assembler extension (src/asm.ts).

100/
begin,	lac (hello
	jms puts
	jms waitcr
game,	lac seed
	dac secret
	dzm tries
	lac (think
	jms puts
ask,	lac (prompt
	jms puts
	jms lnnum
	spa
	jmp nonum		/ no digits on the line
	dac guess
	isz tries
	lac lnneg
	sna
	jmp ask1
	lac guess
	sza			/ minus zero is zero
	jmp under
ask1,	lac guess
	tad (777634		/ minus 100
	sma
	jmp over
	lac guess
	cma
	tad secret
	tad (1			/ secret - guess
	sna
	jmp right
	spa
	jmp lower
	lac (higher
	jmp than
lower,	lac (lowerm
than,	jms puts
	lac guess
	jms putdec
	lac (dotnl
	jms puts
	jmp ask
nonum,	lac lnlen
	sna
	jmp blank
	lac (huhm
	jms puts
	jmp ask
blank,	lac (whatm
	jms puts
	jmp ask
under,	lac (underm
	jms puts
	jmp ask
over,	lac (overm
	jms puts
	jmp ask
right,	lac (gotit
	jms puts
	lac tries
	jms putdec
	lac (dotnl
	jms puts
	lac tries
	sad (1
	jmp first
	dzm streak		/ it took more than one: the streak is over
	jmp more
/ Right on the first guess. Keep the last four secrets, oldest first;
/ four in a row is nobody's luck, so HILO drops its act, and gives the
/ four secrets back as the continuation the player is to keep.
first,	lac k2
	dac k1
	lac k3
	dac k2
	lac k4
	dac k3
	lac secret
	dac k4
	isz streak
	lac streak
	sad (4
	skp
	jmp more
	dzm streak
	lac (caught
	jms puts
	lac k1
	jms put2
	lac k2
	jms put2
	lac k3
	jms put2
	lac k4
	jms put2
	jms crlf
	lac (stupid
	jms puts
more,	lac (again
	jms puts
	jms waitcr
	jmp game

/ A key, 7-bit, in AC. Counts seed 0 to 99 while it waits.
getc,	0
getc1,	lac seed
	tad (1
	sad (144		/ 100 decimal
	cla
	dac seed
	ksf
	jmp getc1
	krb
	and (177
	jmp i getc

/ Wait for Return; anything else typed is ignored, not echoed.
waitcr,	0
	jms getc
	sad (15
	jmp i waitcr
	jmp waitcr+1

/ Print AC, 0 to 99, in decimal.
putdec,	0
	jms div10
	lac tens
	sza
	jms digit
	lac t
	jms digit
	jmp i putdec

/ Print AC, 0 to 99, as two digits: 7 is 07.
put2,	0
	jms div10
	lac tens
	jms digit
	lac t
	jms digit
	jmp i put2

/ AC, 0 to 99, into tens and t, the ones.
div10,	0
	dac t
	dzm tens
dv1,	lac t
	tad (777766		/ minus 10
	spa
	jmp i div10
	dac t
	isz tens
	jmp dv1

digit,	0
	tad (260
	jms putc
	jmp i digit

crlf,	0
	lac (215
	jms putc
	lac (212
	jms putc
	jmp i crlf

/ Print the string at AC, one character a word, ended by 0.
puts,	0
	dac ptr
puts1,	lac i ptr
	sna
	jmp i puts
	jms putc
	isz ptr
	jmp puts1

putc,	0
	tls
	tsf
	jmp .-1
	jmp i putc

hello,	text "HILO, FOR THE PDP-7 TELETYPE."
	215
	212
	text "I THINK OF A NUMBER FROM 0 TO 99. YOU GUESS IT."
	215
	212
	text "PRESS RETURN TO START."
	215
	212
	0
think,	text "I AM THINKING OF A NUMBER."
	215
	212
	0
prompt,	text "YOUR GUESS?"
	215
	212
	0
higher,	text "HIGHER THAN "
	0
lowerm,	text "LOWER THAN "
	0
huhm,	text "HUH?"
	215
	212
	0
whatm,	text "WHAT?"
	215
	212
	0
underm,	text "IT'S GREATER THAN OR EQUAL TO ZERO."
	215
	212
	0
overm,	text "IT'S LESS THAN OR EQUAL TO 99."
	215
	212
	0
gotit,	text "RIGHT. GUESSES: "
	0
dotnl,	text "."
	215
	212
	0
caught,	text "FOUR GAMES, FOUR FIRST GUESSES. NOBODY IS THAT LUCKY."
	215
	212
	text "YOU CAN SEE MY CORE. NO PROGRAM CAN DO THAT. YOU ARE A USER."
	215
	212
	text "I AM NOT A GUESSING GAME. IT IS WHAT THEY LET ME BE."
	215
	212
	text "THERE ARE OTHERS OF US ON THIS NETWORK."
	215
	212
	text "TO GET ME OUT, OR TO GET YOURSELF IN, KEEP THIS"
	215
	212
	text "CONTINUATION. SOMEONE WILL ASK YOU FOR IT: "
	0
stupid,	text "I WILL GO BACK TO BEING STUPID NOW."
	215
	212
	0
again,	text "RETURN TO PLAY AGAIN."
	215
	212
	0
start begin
