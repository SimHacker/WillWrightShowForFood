-- Copyright The Turing Institute 1989 --
-- sccsid = "@(#)latex.r 1.3 12/19/89 Tim Niblett (Turing Institute)" --

<? _

-- general rules --

when	top			
do 		[	cfile = infile & ".aux";
			ffile = infile & ".fun";
			tell(format & ".tolk");
			if (getenv("HNHOME") == "")	
				printf("warining: No HNHOME, drawing files will be incorrect!\n");
			else
				drawdir = getenv("HNHOME") & "/man/draw";
			copyright = "
			\\noindent This software is the copyright of the
			Turing Institute.  It may be freely used and modified
			for research and development purposes.
			We require a brief acknowledgement in any research paper
			or other publication where this software has made a
			significant contribution.  If you wish to use it for
			commercial gain, you must contact the Turing Institute
			for conditions of use.
			
			\\begin{center}
			The General Manager, \\\\
			The Turing Institute,  \\\\
			George House, 
			36 North Hanover Street, \\\\
			Glasgow G1 2AD, United Kingdom. \\\\
			Tel: +44 41 552 6400, E-mail: postmaster@uk.ac.turing.
			
			\\end{center}";
		]

crossdef(file,key,value)
[
	if (empty(unspace(key))) {
		printf("warning: trying to define '%' with no key in %\n",
			value,file);
	} else
		cdef(file,key,value);
]

-- when	/top --
-- do		[	statistics(); --
-- 		] --

-- counting the heading numbers --
when	section		
do 		[	section = section + 1;
			subsec = 0; 
			ssubsec = 0; 
		]
when	subsec			
do 		[	subsec = subsec + 1;
			ssubsec = 0; 

		]
when	ssubsec			
do 		[	ssubsec = ssubsec + 1;
		]

-- setting the heading levels --
when	section			
do 		[	$0:num = section;
			fignum = 0;
			tabnum = 0;
			dispnum = 0;
		]
when	subsec			
do 		[	$0:num = section & "." & subsec;
		]
when	ssubsec			
do 		[	$0:num = section & "." & subsec & "." & ssubsec;
		]

when	section, subsec, ssubsec
do		[	cdef(cfile,$0:id,$0:num);
		]
		
-- counting list items --
when	itemize
do		[	itemize:label = "-";
		]
when	enum
do		[	enum:num = 0;
		]
when	enum:item
do		[	enum:num = enum:num + 1;
			enum:label = enum:num & ")";
		]
		
-- footnotes/table/figure/equation references --
-- footnotes seem to have no id's --
when	figure, table, dispeq
do		[	cdef(cfile,$0:id,replace($0:name));
		]

-- verbatim-like environments --
when	verbatim, ineq, dispeq
do		[stopreplace();
		]

when	/verbatim, ineq, dispeq
do		[startreplace();
		]


-- End of General Rules --
>

<? TEX -- TeX Translation rules --


when 	top
do		"% Automatically generated TeX from SGML\n
\\documentstyle[twoside,12pt,hn,makeidx]{article}\n
\\makeindex\n
\\raggedbottom
\\reversemarginpar
\\renewcommand{\\topfraction}{0.9}
\\renewcommand{\\textfraction}{0.1}

% Definitions for codeitems
\\newlength{\\codeoff}
\\setlength{\\codeoff}{1.2in}
\\newlength{\\predoff}
\\setlength{\\predoff}{0.5\\codeoff}
\\newlength{\\extramargin}
\\setlength{\\extramargin}{0.5in}
\\addtolength{\\oddsidemargin}{\\extramargin}
\\addtolength{\\marginparwidth}{\\extramargin}
\\def\\cf{\\sf}
\\def\\mymargin#1{\\marginpar{\\small\\raggedright #1}}

\\def\\codeitemlabel#1{\\relax\\makebox[\\codeoff][r]{\\cf#1}}
\\def\\codeitem{\\list{}{\\labelwidth\\codeoff \\itemindent 0pt
 \\labelsep 18pt
 \\leftmargin\\codeoff
 \\let\\makelabel\\codeitemlabel}}
\\let\\endcodeitem\\endlist

\\def\\preditemlabel#1{\\relax\\makebox[\\predoff][l]{\\cf#1}}
\\def\\preditem{\\list{}{\\labelwidth\\predoff \\itemindent 0pt
  \\labelsep 0in
  \\leftmargin \\predoff
  \\let\\makelabel\\preditemlabel}}
\\let\\endpreditem\\endlist

% pred name args
\\def\\pred#1#2{
\\filbreak
\\item [{#1#2}]\\
}

% proc name input-args output-args
\\def\\proc#1#2#3{%
\\filbreak
\\item [#1] #2 {\\cf #1} #3\\par
}
\\def\\myinfo#1#2#3#4{
\\makebox[1in][r]{#1} % input args
\\ \\ 
\\makebox[1.5in][l]{\\cf{#2} #3}	% proc output args
\\ \\ 
\\hfil
\\parbox[t]{3in}{\\raggedright #4}}
\\input{picdef}
"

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
when	"LaTeX"	do	"\\LaTeX\\ "
when	"|"
do	[	if (in_rowspec)
			output("|");
		else
			output("$\\mid$");
	]
when	"\""
do	[	if (inquotes)
			output("''");
		else
			output("``");
		inquotes = !inquotes;
	]

when	"\n"
do	[	if (inquote)
			output("\\\\\n");
		else
			output("\n");
	]

-- Author/Editor always has a newline after an end tag --
-- which results in a space being output.              --
-- don't insert a space if a '.' ',' or ')' follows, as is usual in a REF. --

when "\n[,\.)]"	do	[output("%",substring(match,1,1));]


when "\012"
do	[	if (!need_delim)
			output("\n");
	]

-- end special characters --

when	quote	do
	[	inquote = 1;
	]

when	/quote	do
	[	inquote = 0;
	]

when	p
do	[	inquotes = 0;
	]


-- the start of the document --
when 	head:title
do	[	output("\\title{");
		keep();
	]

when	head:/title
do	[	articletitle = kept();
		output(articletitle);
		output("}\n");
	]

when	head:author
do		"\\author{"

when	head:/author
do		"}\n"

when	head:date
do		"\\date{"

when 	head:/date
do		"}\n"

when	head:abstract
do	[	keep();
	]

when	head:/abstract
do	[	texabst = kept();
	]

when	/head
do	[	output("\\begin{document}\n");
		output("\\bibliographystyle{plain}\n\\maketitle\n");
		output("\\thispagestyle{empty}\n");
		output("\\newpage\n");
		output("\\noindent ");
		output(texabst);
		output("\\vfill\n");
		output(copyright);
		output("\\cleardoublepage\n");
		output("\\pagestyle{myfooter}\n");
		output("\\def\\myrighthead{\n{\\sf Beta Release}\\hrulefill ");
		output(articletitle & "}\n");
		output("\\def\\mylefthead{\n" & articletitle);
		output("\\hrulefill{\\sf Beta Release}\n}\n");
		output("\\markboth{}{}\n\n");
		output("\\tableofcontents\n\\cleardoublepage\n");
		output("\\listoffigures\n\\cleardoublepage\n");
	]

when	/article
do	[	output("\n\\printindex\n");
		if (glossary != "") {
		  output("\\cleardoublepage\n\\section{Glossary}\n");
		  output("\\begin{description}");
		  output(glossary);
		  output("\n\\end{description}\n");
		}
		output("\n\\bibliography{myrefs}");
		output("\n\\end{document}\n");
	]

-- headings --
when	section:ti
do		"\\cleardoublepage\n\\section{"

when	subsec:ti
do		"\\subsection{"

when	ssubsec:ti
do		"\\subsubsection{"

when	section:/ti, subsec:/ti, ssubsec:/ti
do	[	output("}\n");
		output("\\label{%}\n",replace($1:id));
	]

-- paragraphs --
when	p
do		"\n"

when	/p
do		"\n\n"

-- lists --
when	itemize
do		"\n\\begin{itemize}"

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

-- functions --
when	funcs
do	[	firstfunc = 1;
	]
	
when	/funcs
do	[	if (!firstfunc)
			output("\\filbreak\n\\end{%}\n", functype);
	]

when	psfun, cfun, lfun
do	[	if (firstfunc) {
			output("\\begin{codeitem}\n");
			functype = "codeitem";
			firstfunc = 0;
		}
	]
when	plfun
do	[	if (firstfunc) {
			output("\\begin{preditem}\n");
			functype = "preditem";
			firstfunc = 0;
		}
	]

when 	cfun
do	[	output("\\index{C Functions!%}\n\\label{%}\n", replace($0:id), $0:id);
	]

when 	lfun
do	[	output("\\index{Lisp Functions!%}\n\\label{%}\n", replace($0:id), $0:id);
	]
when 	plfun
do	[	output("\\index{Prolog Predicates!%}\n\\label{%}\n",
			replace($0:id), $0:id);
	]

when 	psfun
do	[	if ($0:class) {
			index = $0:class & "!" & replace($0:id);
			label = $0:class & ":" & $0:id;
		} else {
			index = replace($0:id);
			label = $0:id;
		}
		output("\\index{HyperNeWS Methods!%}\n\\label{%}\n",index,label);
	]

when	psfun, cfun, lfun
do	[
		output("\\proc{" & replace($0:id) & "}");
	]

when	plfun
do	[
		output("\\pred{");
		output(replace($0:functor));
		output("}");
	]

when	/psfun,/plfun, /cfun, /lfun
do	"\n\n"

when	psfun:intro, plfun:intro, cfun:intro, lfun:intro
do	[	keep();
	]

when	psfun:/intro, plfun:/intro, cfun:/intro, lfun:/intro
do	[	kept();
	]

when	psfun:args, cfun:return, lfun:return
do	"{"

when	psfun:/args, cfun:/return, lfun:/return
do	"}"

when	cfun:args, lfun:args
do	"{("

when	cfun:/args, lfun:/args
do	")}"

when	plfun:args
do	"{"

when	plfun:/args
do	"}"

when	funcs:_:dcr
do	"\n"

when	psfun:errs,plfun:errs, cfun:errs, lfun:errs
do	[ keep();
	]
	
when	psfun:/errs,plfun:/errs, cfun:/errs, lfun:/errs
do	[ errors = kept();
	  if (!empty(errors)) {
		output("\n\n\\begin{description}\n");
		output("\\item[{\\sc errors}]\\ \n\n\\nopagebreak[4]\n");
		output("%\n",errors);
		output("\\end{description}\n");
	  }
	]

when	psfun:see,plfun:see, cfun:see, lfun:see
do	[ keep();
	]

when	psfun:/see,plfun:/see, cfun:/see, lfun:/see
do	[ see = kept();
	  if (!empty(see)) {
		output("\n\n\\begin{description}\n");
		output("\\item[{\\sc see also}]\\ \n\n\\nopagebreak[4]\n");
		output("%\n",see);
		output("\\end{description}\n");
	  }
	]

-- variables --

when	vars
do	[	firstvar = 1;
	]

when	/vars
do	[	if (!firstvar)
			output("\\filbreak\n\\end{%}\n", vartype);
	]

when	hnvar
do	[	if ($0:class)
			index = $0:class & "!" & replace($0:id);
		else
			index = replace($0:id);
		output("\\index{HyperNeWS Variables!%}\n",index);
	]

when	hnvar
do	[
		if (firstvar) {
			output("\\begin{preditem}\n");
			vartype = "preditem";
			firstvar = 0;
		}
		output("\\pred{" & replace($0:id) & "}{}\n");
	]
		
when	/hnvar
do	[	output("\n{\\sc type:} %\n",$0:type);
		output("\n{\\sc default:} % \n",$0:default);
	]

when	hnvar:default
do	[	keep();
	]

when	hnvar:/default
do	[	$1:default = kept();
	]

-- tables --

when table 
do		"\n\\begin{center}\n\\begin{tabular}"

when /table
do		"\n\\end{tabular}\n\\end{center}"

when ttable 
do 	[	
		captiontext = "";
		output("\n\\begin{table}");
		output("\n\\begin{center}\n\\begin{tabular}{%}\\hline\n",
				ttable:ncols);
	]

when /ttable
do	[
		output("\\hline\n\\end{tabular}\n\\end{center}\n");
		if (captiontext) {
			output("\n\\caption{% \\label{%}}\n", 
				captiontext, 
				$0:id);
		}
		output("\\end{table}\n");
	]

when	ttable:caption
do	[	keep();
		break();
	]

when	ttable:/caption
do	[	captiontext = kept();
		break();
	]

when _:rowel
do	[	if (need_delim)
			output(" & ");
		keep();
	]

when _:/rowel
do	[	need_delim = 1;
		if (rowel:ncols) 
		 output("\\multicolumn{%}{%}{%}",rowel:ncols,rowel:format,kept());
		else output(kept());
	]

when	hline
do	[	output("\\hline\n");
	]

when /headrow
do	[	output(" \\\\ \\hline \n");
		need_delim = 0;
	]

when /row
do	[	if (need_delim) output(" \\\\ \n");
		need_delim = 0 ;
	]

-- citations --
when	cite
do		"\\cite{"

when	/cite
do		"} "

-- footnotes --
when 	fn
do	[	output("\\footnote{");
		fn:inquote = inquote;
		inquote = 0;
	]

when	/fn
do	[	output("} ");
		inquote = fn:inquote;
]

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
when idx
do	[	output("\\index{");
		output(replace($0:index));
		if ($0:sub) {
			output("!");
			output(replace($0:sub));
		}
		if ($0:subsub) {
			output("!");
			output(replace($0:subsub));
		}
	]

when /idx
do		"} "

-- glossary --

when /glo
do	[	glossary = glossary & kept() & "\n";
	]

when glos
do	[	keep();
	]

when /glos
do	[	glosskey = kept();
		output(glosskey);
		glossary = glossary & "\n\\item[{\\sf " & glosskey & "}] ";
		keep();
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
do		"\\begin{verbatim}\n"
when	/verbatim
do		"\n\\end{verbatim}"

-- quote --
when quote
do		"\\begin{quotation}\n"

when /quote
do		"\\end{quotation}"

-- equations --

when	ineq
do		"\$ "
when	/ineq
do		" \$"

when	dispeq
do		"\n\$\$\n"

when	/dispeq
do		"\n\$\$"

-- figures --
when	figure
do		"\\begin{figure}[htb]\n"

when	/figure
do		"\n\\end{figure}"

validate_pt(ptsize,file)
[
	if (substring(ptsize,strlen(ptsize)-2,2) != "pt") {
		printf("warning: invalid point size in figure %\n",file);
	}
]

when drawing
do	[
	if (substring(drawing:file,0,1) == "/")
		printf("warning: absolute path name in drawing %\n",drawing:file);
	  validate_pt(drawing:width,drawing:file);
	  validate_pt(drawing:height,drawing:file);
	  output("\\hnspecial{%}{%}{%}{%/%}\n",
		 drawing:width,drawing:height,drawing:scale,drawdir,drawing:file);
	]

when caption
do		"\\caption{"

when /caption
do	[	output(" \\label{");
		output($1:id);
		output("} ");
		output("}\n");
	]

-- end of TEX Translation rules --
>

<? TEXT 
-- Translating SGML to TEXT --
when 	top
do	[	pagewidth = 76;
		footwidth = 76;
		indent = 0;
		format = "fill";
		showingnl = 0;
		listcount = 0;
		undies = "=============================================================================";
	]

-- text rules --

when "\n"
do	[	if (showingnl)
			output("\n");
		else
			output(" ");
	]

-- manual --

when	article
do		"\n\n\n"

when	/article
do	[	output("\n\n\nFOOTNOTES\n\n");
		output(foots);
		output("\n\n\nGLOSSARY\n\n");
		output(glosses);
	]

when	head:title
do	[	keep();
	]

when	head:/title
do	[	par = kept();
		output(format(par,indent,indent,pagewidth,"center"));
		output("\n\n");
	]

when	head:author
do	[	keep();
	]

when	head:/author
do	[	par = kept();
		output(format(par,indent,indent,pagewidth,"center"));
		output("\n\n");
	]

when	head:date
do	[	keep();
	]

when head:/date
do	[	par = kept();
		output(format(par,indent,indent,pagewidth,"center"));
		output("\n\n");
	]

when	head:abstract
do	[	output(format("Abstract",20,20,pagewidth,"left"));
		output("\n\n");
		keep();
	]

when	head:/abstract
do	[	par = kept();
		output(format(par,20,20,pagewidth, "fill"));
	]

-- headings --

when	section:ti, subsec:ti, ssubsec:ti
do	[	output("\n\n");
		output(spaces(indent));
		output("Section %.   ",cref(cfile,$1:id));
	]
		
when	section:/ti, subsec:/ti, ssubsec:/ti
do		"\n\n"

-- paragraphs --

when 	p
do	[	keep();
	]

when 	/p	
do	[	par = kept();
		output("\n");
		output(format(par,indent,indent,pagewidth,format));
	]
		
-- lists --

when 	itemize, enum, desc
do	[	par = kept();
		if (listcount == 0)
			output(format(par,indent,indent,pagewidth,format) & "\n");
		else
			output(format(formatspace(par),0,indent,pagewidth,format));
		indent = indent + 4;
		listcount = listcount + 1;
	]

when 	/itemize, /enum, /desc
do	[	indent = indent - 4;
		listcount = listcount - 1;
		if (listcount > 0)
			output(spaces(indent));
		keep();
	]

when 	item
do	[	output(spaces(indent - 4));
		output($1:label);
		output(spaces(4 - strlen($1:label)));
		keep();
	]

when	_:/item
do	[	par = kept();
		par = format(formatspace(par),indent,indent,pagewidth,format);
		output(substring(par,indent));
	]

when	dlabel
do	[	output("\n");
		keep();
	]

when	/dlabel
do	[	par = kept();
		output(format(par,indent,indent,pagewidth,format) & "\n");
		keep();
	]

-- tables --

when	table
do	[	par = kept();
		tabnum = tabnum + 1;
		cdef(cfile,$0:id,section & "." & tabnum);
		output(format(par,indent,indent,pagewidth,format));
		output("\n--- TABLE % ---\n\n",section & "." & tabnum );
	]

when	/table
do	[	output("\n\n--- END TABLE ---\n\n");
		keep();
	]

when 	ttable
do	[	par = kept();
		tabnum = tabnum + 1;
		cdef(cfile,$0:id,section & "." & tabnum);
		output(format(par,indent,indent,pagewidth,format));
		output("\n--- TABLE % ---\n\n",section & "." & tabnum );
	]

when 	/ttable
do	[	output("\n\n--- END TABLE ---\n\n");
		keep();
	]

when row, headrow
do	[	rr = "";
	]

when	/row
do	[	len = max(pagewidth - strlen(rr) - indent,0);
		output( spaces(indent) & rr & spaces(len) & "\n" );
	]

when	/headrow
do	[	len = max(pagewidth - strlen(rr) - indent,0);
		headout = spaces(indent) & rr & spaces(len) & "\n";
		output( headout);
		output(substring(undies, 0, strlen(headout)-1));
	]

when rowel
do	[	keep();
	]

when	/rowel
do	[	xx = kept();
		rr = rr & xx & spaces(max(20 - strlen(xx),1));
	]


-- references --
when 	ref
do	[	if (ref:type == "SECTION")
			output("section %",cref(cfile,ref:id));
		else if (ref:type == "FN")
			output(cref(cfile,ref:id));
		else if (ref:type == "DEF")
			output("%()",cref(cfile,ref:id));
	]

-- equations --

when	ineq
do		" \$ "
when	/ineq
do		" \$ "

when	dispeq
do	[	par = kept();
		dispnum = dispnum + 1;
		cdef(cfile, $0:id, section & "." & dispnum);
		output(format(par,indent,indent,pagewidth,format));
		output("\$\$ (%)\n", section & "." & dispnum);
	]

when	/dispeq
do	[	output("\n\$\$");
		keep();
	]

-- verbatim --

when	verb
do	[	output("#");
	]

when	/verb
do	[	output("#");
	]

when	verbatim, quote
do	[	par = kept();
		output(format(par,indent,indent,pagewidth,format));
		output("\n\n");
		showingnl = showingnl + 1;
	]

when	/verbatim, /quote
do	[	output("\n\n");
		showingnl = showingnl - 1;
		keep();
	]


-- figures --
when 	figure
do	[	par = kept();
		fignum = fignum + 1;
		cdef(cfile,$0:id,section & "." & fignum);
		output(format(par,indent,indent,pagewidth,format));
		output("--- FIGURE % ---\n\n",section & "." & fignum);
	]

when 	/figure
do	[	output("\n\n--- FIGURE ---\n\n");
		keep();
	]


-- footnotes --

when 	fn
do	[	footcount = footcount + 1;
		output("*" & footcount & "*");
		keep();
	]

when	/fn
do	[	par = format(kept(),16,16,pagewidth,format);
		foots = foots & footcount & "\n" & par & "\n";
	]

-- glossary --

when	glos
do	[	keep();
	]

when	/glos
do	[	glosses = glosses & kept() & "\n\n";
		keep();
	]


when	/glo
do	[	glosses = glosses & kept() & "\n\n\n";
	]

-- index --

when	idx
do	[	keep();
	]

when	/idx
do	[	kept();
	]

-- citations --

when	cite
do	[	output("(%)",cref(cfile,cite:id));
		keep();
	]

when	/cite
do	[	kept();
	]

-- footnotes --

when 	fn
do	[	output("*" & fn:name & "*");
		keep();
	]

when	/fn
do	[	par = format(kept(),16,16,pagewidth,format);
		glos = glos & fn:name & "\n" & par & "\n";
	]

-- end of TEXT Translation rules --
>
