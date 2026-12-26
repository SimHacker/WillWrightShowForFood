
<? TEX -- rules for TEX --

when top do
[
	cfile = infile & ".aux";
]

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

-- references --
when 	ref
do	[	if (ref:type == "SECTION")
			output("Section~\\ref{%}",ref:id);
		else if (ref:type == "FIGURE")
			output("Fig.~\\ref{%}",ref:id);
		else if (ref:type == "TABLE")
			output("Table~\\ref{%}",ref:id);
		else if (ref:type == "ENUM")
			output("Item~(\\ref{%})",ref:id);
		else if (ref:type == "FUNC")
			output("{\\sf % }",replace(ref:id));
		else if (ref:type == "PLFUNC")
			output("{\\sf % \\index{%}}",replace(ref:id),replace(ref:id));
		else if (ref:type == "CFUNC")
			output("{\\sf % \\index{%}}",replace(ref:id),replace(ref:id));
		else if (ref:type == "PSFUNC")
			output("{\\sf % \\index{%}}",replace(ref:id),replace(ref:id));
		else if (ref:type == "EQ")
			output("Equation~(\\ref{%})",ref:id);
	]

-- indexes --
when plfun
do	[ 
	x = x & "\\begin{slide}{}\n" & "{ ";
	name = replace($0:id);
]
when /plfun
do	[
	x = x & " {\\bf " & replace($0:id) & "}" & args & "}\n\n" &
		"{DESCRIPTION}\n\n" & "{\\small" &  dcr & "\n}";
	if (errs) {
		x = x & "{ERRORS}\n\n" & "{\\small " & errs & "}\n\n\\end{slide}\n\n";
	}
]


when plfun:dcr
do	[
	keep();
]
when plfun:/dcr
do	[
	dcr = kept();
]

when plfun:errs
do	[
	keep();
]
when plfun:/errs
do	[
	errs = kept();
]

when plfun:args
do	[
	keep();
]
when plfun:/args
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

when plfun:_ do
[	break();
]
when plfun:/_
do	[
	break();
]

when plfun:_:_ do
[	break();
]
when plfun:/_:/_ do
[	break();
]

when plfun:_:_:_ do
[	break();
]
when plfun:/_:/_:/_ do
[	break();
]
when plfun:_:_:_:_ do
[	break();
]
when plfun:/_:/_:/_:/_ do
[	break();
]
when plfun:_:_:_:_:_ do
[	break();
]
when plfun:/_:/_:/_:/_:/_ do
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
