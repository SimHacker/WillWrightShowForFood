# @(#)Makefile 1.1 12/13/89 Tim Niblett (Copyright the Turing Institute 1989)


convidx:	convidx.lex
		lex convidx.lex
		cc -o convidx lex.yy.c -ll


clean:	FRC
	-/bin/rm -f lex.yy.c


FRC:
