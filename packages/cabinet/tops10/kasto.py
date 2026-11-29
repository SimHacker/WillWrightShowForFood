#!/usr/bin/env python3
"""Make KASTO.BCL, the Essex BCPL library's NEWVEC module for a KA10, from BCPL.tap.

  python3 kasto.py tapes/BCPL.tap mud86src/KASTO.BCL

BCLSTO.BCP (18-Dec-1978) grows the default NEWVEC region downward from page 377 with the
PAGE. UUO, which only VM monitors on a KI10 or KL10 have. This copy grows it upward from
.JBREL with CORE, leaving 8 pages above the stack, and refuses to reach the high segment.
"""
import sys

from taptext import tape_text


def kasto(text: str) -> str:
    text = text.replace("\r", "")
    a = text.index("SUBFILE: BCLSTO.BCP")
    a = text.index("\n", a) + 1
    s = text[a:text.index("\\\\\\\\\\", a)].rstrip() + "\n"

    def sub(old, new):
        nonlocal s
        assert s.count(old) == 1, old
        s = s.replace(old, new)

    sub("//\tand FREESPACE/INITIALISEIO\n",
        "//\tand FREESPACE/INITIALISEIO\n"
        "//\tKA10 (no VM): the default region grows upward from JBREL, GETPAGE uses CORE\n")
    sub('GET "BCL:KERNEL"\n$LIST\n', 'GET "BCL:KERNEL"\n$LIST\nEXTERNAL "." $( JBREL $)\n')
    sub("    ORIGIN:    #377\n", "    ORIGIN:    0\n")
    sub("    QUANTUM:   -2\n", "    QUANTUM:   2\n")
    sub("    PAGE:      #377\n", "    PAGE:      0\n")
    sub("        LET D, ORIG, SIZ = NIL, NIL, NIL\n",
        "        LET D, ORIG, SIZ, FIRST = NIL, NIL, NIL, FALSE\n")
    sub("\t    D := 1\n\t    ORIG := #1000*PAGE",
        "\t    D := 1\n"
        "\t    FIRST := (PAGE<<9) <= (JBREL /\\ #777777)\n"
        "\t    IF FIRST DO PAGE := ((JBREL /\\ #777777)>>9)+9\t// 8 PAGES OF STACK BELOW\n"
        "\t    ORIG := #1000*PAGE")
    sub("        SIZE^ORIG, LINK^ORIG := SIZ, 0\n",
        "        IF FIRST DO SL := ORIG-1\n        SIZE^ORIG, LINK^ORIG := SIZ, 0\n")
    a = s.index("AND GETPAGE(N) = VALOF")
    b = s.index("$]", a) + 2
    s = s[:a] + """AND GETPAGE(N) = VALOF 
TEST (N<<9) < SL THEN RESULTIS FALSE
OR
$[
	$MOVE	B,N
	$ADDI	B,1
	$LSH	B,9
	$SUBI	B,1		//LAST WORD OF PAGE N
	$CAIL	B,#400000	//HIGH SEGMENT STARTS AT 400000
	$JRST	FAIL
	$CAMG	B,JBREL		//ALREADY IN CORE?
	$JRST	OK		//THEN OK
	$CORE	B,0		//GROW THE LOW SEGMENT
	$JRST	FAIL
	$JRST	OK
   FAIL:$SETZ	AC,0
	$( RETURN $)

   OK:	$MOVE	AC,N
	$LSH	AC,9
	$CAMGE	AC,FL		//LOWER THAN LAST FL?
	$MOVEM	AC,FL		//YES, BECOMES NEW FL
	$SETO	AC,0
$]""" + s[b:]
    return s.replace("\n", "\r\n")


if __name__ == "__main__":
    tape, out = sys.argv[1:3]
    open(out, "w", newline="").write(kasto(tape_text(tape)))
