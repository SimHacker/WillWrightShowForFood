
<? TEX -- rules for TEX --


-- special characters --
when	"$"	do	"\\$"
when	"&"	do	"\\&"
when	"%"	do	"\\%"
when	"#"	do	"\\#"
when	"_"	do	"\\_"
when	"<"	do	"$<$"
when	">"	do	"$>$"
when	"{"	do	"\\{"
when	"}"	do	"\\}"
when	"\n\n"	do	"\n"
when	"\\"	do	"\\mbox{$\\backslash$}"

when cfun
do	[ 
	x = x & "\\begin{slide}{}\n" & "{ ";
	name = replace($0:id);
]
when /cfun
do	[
	x = x & ret & " {\\bf " & replace($0:id) & "}(" & args & ")}\n\n" &
		"{DESCRIPTION}\n\n" & "{\\small" &  dcr & "\n}";
	if (errs) {
		x = x & "{ERRORS}\n\n" & "{\\small " & errs & "}\n\n\\end{slide}\n\n";
	}
]

when cfun:return
do	[
	keep();
]
when cfun:/return
do	[
	ret = kept();
]

when cfun:dcr
do	[
	keep();
]
when cfun:/dcr
do	[
	dcr = kept();
]

when cfun:errs
do	[
	keep();
]
when cfun:/errs
do	[
	errs = kept();
]

when cfun:args
do	[
	keep();
]
when cfun:/args
do	[
	args = "{\\small " & kept() & "}";
]
-- paragraphs --
when	p
do		"\n"

when	/p
do		"\n\n"

-- lists --
when	itemize
do		"\n\\begin{itemize}\n"

when	/itemize
do		"\n\\end{itemize}\n"

when	enum
do		"\n\\begin{enumerate}"

when	/enum
do		"\n\\end{enumerate}\n"

when	desc
do 		"\n\\begin{description}\n"

when	/desc
do		"\n\\end{description}\n"

when	itemize:item,enum:item
do		"\n\\item\n"

when	dlabel
do		"\n\\item\[{\\sf "

when	/dlabel
do		" }]\\ \n\n\\nopagebreak[4]\n"

when	dlabel:verb
do	[	break();
	]

when	dlabel:/verb
do	[	break();
	]

-- emphasis --
when	it
do		"{\\it "
when	em
do		"{\\em "
when	bf
do		"{\\bf "
when	sc
do		"{\\sc "
when	tt
do		"{\\tt "
when	sf
do		"{\\sf "


when	/it, /em, /bf, /sc, /tt, /sf
do		"}"

-- verbatim --

when	verb
do		"{\\tt "
when	/verb
do		"}"

when	verbatim
do	[
	output("\\begin{verbatim}\n");
	stopreplace();
	]
when	/verbatim
do	[
	output("\n\\end{verbatim}");
	startreplace();
	]

-- quote --
when quote
do		"\\begin{quotation}\n"

when /quote
do		"\\end{quotation}"

-- DEFAULT --

when cfun:_ do
[	break();
]
when cfun:/_
do	[
	break();
]

when cfun:_:_ do
[	break();
]
when cfun:/_:/_ do
[	break();
]

when cfun:_:_:_ do
[	break();
]
when cfun:/_:/_:/_ do
[	break();
]
when cfun:_:_:_:_ do
[	break();
]
when cfun:/_:/_:/_:/_ do
[	break();
]

when _ do
[	keep();
]
when /_ do
[	kept();
]

when /top do
[	tell("slides.tex");
	output(x);
]
>
