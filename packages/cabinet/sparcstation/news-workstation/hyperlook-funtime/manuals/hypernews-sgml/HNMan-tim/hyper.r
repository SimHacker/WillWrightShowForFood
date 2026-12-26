-- Copyright The Turing Institute 1989 --
-- sccsid = "@(#)hyper.r 1.5 1/4/90 Tim Niblett (Turing Institute)"; --

<? _

-- general rules --

when	top			
do 	[	cfile = infile & ".aux";
		ifile = infile & ".index";
		tell(format & ".tolk");
	]

when	/top
do	[	tell(ifile);
		output(index);
		tell(infile & sep & format);
 	]

-- counting the heading numbers --
when	section		
do 	[	section = section + 1;
		subsec = 0; 
		ssubsec = 0;
		funvar = 0;
		$0:label = "Section" & sep & section;
		$0:shortlabel = "s" & sep & section;
		shortlab = $0:shortlabel;
		currentlabel = $0:label;
	]
when	subsec			
do 	[	subsec = subsec + 1;
		ssubsec = 0;
		funvar = 0;
		$0:label = $1:label & sep & subsec;
		$0:shortlabel = $1:shortlabel & sep & subsec;
		shortlab = $0:shortlabel;
		currentlabel = $0:label;
	]
when	ssubsec			
do 	[	ssubsec = ssubsec + 1;
		para = 0;
		funvar = 0;
		$0:label = $1:label & sep & ssubsec;
		$0:shortlabel = $1:shortlabel & sep & ssubsec;
		shortlab = $0:shortlabel;
		currentlabel = $0:label;
	]
when	para			
do 	[	para = para + 1;
		$0:label = $1:label & sep & para;
		$0:shortlabel = $1:shortlabel & sep & para;
		shortlab = $0:shortlabel;
		currentlabel = $0:label;
		funvar = 0;
	]

-- setting the heading levels --
when	section			
do 	[	$0:num = section;
		fignum = 0;
		tabnum = 0;
		dispnum = 0;
	]
when	subsec			
do 	[	$0:num = section & sep & subsec;
	]
when	ssubsec			
do 	[	$0:num = section & sep & subsec & sep & ssubsec;
	]

when	section, subsec, ssubsec, para
do	[	crossdef(cfile,$0:id,$0:label);
		$0:isleaf = 0;
		$0:needkeep = 1;
	]
		
-- Work out whether you're in a leaf or not --
when	section:p, subsec:p, ssubsec:p, para:p
do	[
		$1:isleaf = 1;
	]

-- counting list items --
when	itemize
do	[	itemize:label = "-";
	]
when	enum
do	[	enum:num = 0;
	]
when	enum:item
do	[	enum:num = enum:num + 1;
		enum:label = enum:num & ")";
	]

when it, bf, rm, em, sl, sf, sc, tt, verb
do	"\001\004"
when /it, /bf, /rm, /em, /sl, /sf, /sc, /tt, /verb
do	"\001\001"
		
-- footnotes/table/figure/equation references --

when	fn
do	[
		footcount = footcount + 1;
		$0:label = "Footnote" & sep & footcount;
	]
when	figure
do	[
		figcount = figcount + 1;
		$0:label = "Figure" & sep & figcount;
	]

-- footnotes seem to have no keys --
when	figure, table, dispeq
do	[	crossdef(cfile,$0:id,$0:label);
	]

-- indexes --

makeindex(iindex,sub,subsub,label) [
	iitext = replace(iindex);
	if (sub) {
		iitext = iitext & "!" & replace(sub);
	}
	if (subsub) {
		iitext = iitext & "!" & replace(subsub);
	}
	result = "\\indexentry{" & iitext 
		& "}{" & label & "}\n";
]
			
-- verbatim environments --
when	table, verb, verbatim
do	[stopreplace();
	]

when	/table, /verb, /verbatim
do	[startreplace();
	]

-- End of General Rules --
>

<? HN 
-- Translating SGML to HYPERNEWS --
when 	top
do	[	pagewidth = 80;
		footwidth = pagewidth;
		indent = 0;
		format = "fill";
		sep = "-";
		showingnl = 0;
		listcount = 0;
		undies = "=============================================================================";
	]
slab()
[
	result = "\001\002";
]

flab()
[
	result = "\001\001";
]

parout(text)
[
	output(substring(format(text,indent,indent,pagewidth,format),
			max(paroffset + indent -4,0), 10000));
	paroffset = 0;
]

bbracket(text)
[
	result = slab() & text & flab();
]

boldbracket(text)
[
	result = "\001\003" & text & "\001\001";
]

crossdef(file,key,val)
[
	if (empty(unspace(key))) {
		printf("warning: attempt to define '%' with empty key in %\n",
				val,file);
	} else
		cdef(file,key,val);
]

hfill(left,right)
[
	pad = spaces(pagewidth - strlen(left) - strlen(right) - indent);
	result = spaces(indent) & left & pad & right;
]

bracket(txt)
[
	result = "{" & txt & "}";
]

-- text rules --

when "{"
do	[output("\\{");]
when "}"
do	[output("\\}");]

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
do	[	output(foots);
		output("\n\n{gloss}\n\n");
		output(glosses);
		output("{}\n\n");
		output(psfuns);
		output(hnvars);
		output(cfuntxt);
		output(figtext);
		output("\n{index!Index}\n");
	]

when	head
do	[
		keep();
	]

when	/head
do	[
		par = kept();
	]

when	head:title
do	[	keep();
	]

when	head:/title
do	[	par = kept();
		title = par & "\n";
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

when	/body
do	[
		output("\n{" & "main" & "!" & title & "}\n\n");
		output($0:txt & "\n{}\n\n");
	]

-- headings --

when	section:ti, subsec:ti, ssubsec:ti, para:ti
do	[	keep();
	]
		
when	section:/ti, subsec:/ti, ssubsec:/ti, para:ti
do	[	tmp = kept();
		$1:title = tmp;
		$2:txt = $2:txt & hfill(tmp, bbracket($1:label)) & "\n";
	]

when	section:p, subsec:p, ssubsec:p, para:p
do	[
		if ($1:needkeep) {
			keep();
			$1:needkeep = 0;
		}
	]

when	/section, /subsec, /ssubsec, /para
do	[
		if ($0:isleaf) {
			$0:txt = $0:txt & kept();
		}
		output("\n{" & $0:label & "!" & $0:title & "}\n\n");
		output($0:txt & "\n{}\n");
	]

-- paragraphs --

when	p
do	[	keep();
	]

when 	/p	
do	[	par = kept();
		output("\n");
		parout(par);
	]
	
-- functions --
when	funcs
do	[	par = kept();
		parout(par);
		output("\n");
	]
when	/funcs
do	[	keep();
	]

when	psfun
do	[	argcount = 0;
		funvar = funvar + 1;
		secid = currentlabel & sep & funvar;
		index = index & makeindex("PS functions",$0:class,$0:id,
			shortlab & sep & funvar);
		if (($0:class == "Addressing") 
		   || ($0:class == "MessagePassing"))
			crossdef(cfile, $0:id, secid);
		else 
			crossdef(cfile, $0:class & ":" & $0:id, secid);
	]

when	psfun:intro
do	[	keep();
	]
	
when	psfun:/intro
do	[	$1:int = kept();
	]
	
when	psfun:args
do	[	if (argcount == 0)
			keep();
	]

when	psfun:/args
do	[	if (argcount == 0) {
			argcount = 1;
			output(" " & boldbracket($1:id) & " ");
			break;
		} else {
			argtext = kept();
			output(spaces(indent) & argtext & "\n");
			output(hfill("", $1:int & " " & bbracket(secid)));
			output("\n\n");
			keep();
		}
	]

when	psfun:/dcr
do		"\n\n"

when	psfun:errs
do	[	keep();
	]

when	psfun:/errs
do	[
		errs = formatspace(kept());
		if (!empty(errs)) {
			output("ERRORS\n");
			output(format(errs,4,4,pagewidth,format));
			output("\n");
		}
	]

when	psfun:see
do	[	keep();
	]

when	psfun:/see
do	[
		seealso = formatspace(kept());
		if (!empty(seealso)) {
			output("SEE ALSO\n");
			output(format(seealso,4,4,pagewidth,"left"));
			output("\n");
		}
	]

when	/psfun
do	[	psfuns = psfuns & "\n{" & secid & "!" & $0:id & "}\n\n" &
			argtext & "\n\n" & kept() & "\n{}\n\n";
	]

when	plfun
do	[	funvar = funvar + 1;
		$0:label = currentlabel & sep & funvar;
		crossdef(cfile, $0:id, $0:label);
		longtxt = "\n{" & $0:label & "!" & 
			$0:functor & "}\n";
		index = index & makeindex("Prolog functions",$0:id,"",
				shortlab & sep & funvar);
	]

when	cfun
do	[	funvar = funvar + 1;
		$0:label = currentlabel & sep & funvar;
		crossdef(cfile, $0:id, $0:label);
		longtxt = "\n{" & $0:label & "!" & $0:id & "}\n";
		index = index & makeindex("C functions",$0:id,"",
				shortlab & sep & funvar);
	]
	
when	/plfun
do	[	declare = longtxt & boldbracket($0:functor) & $0:ar;
		cfuntxt = cfuntxt & declare & "\n\n" & $0:dc & 
				err & see & "\n{}\n";
	]
when	/cfun
do	[	declare = longtxt & $0:ret & " " & 
			boldbracket($0:id) & "(" & $0:ar & ")";
		cfuntxt = cfuntxt & declare & "\n\n" & $0:dc & 
				err & see & "\n{}\n";
	]
	
when	cfun:intro, plfun:intro
do	[	keep();
	]

when	cfun:/intro, plfun:/intro
do	[	$1:int = kept();
	]

when	cfun:return
do	[	keep();
	]

when	cfun:/return
do	[	$1:ret = kept();
	]

when	cfun:args, plfun:args
do	[	keep();
	]

when	plfun:/args
do	[	$1:ar = kept();
		output("\n%\001\001%\n",boldbracket($1:functor),$1:ar);
		output(hfill("", $1:int & " " & bbracket($1:label)));
		output("\n");
	]
when	cfun:/args
do	[	$1:ar = kept();
		output("\n% %(%)\n",$1:ret,$1:id,$1:ar);
		output(hfill("", $1:int &" " &  bbracket($1:label)));
		output("\n");
	]

when	cfun:dcr, plfun:dcr
do	[	keep();
	]

when	cfun:/dcr, plfun:/dcr
do	[	$1:dc = kept();
	]
	
when	cfun:errs, plfun:errs
do	[	keep();
	]
	
when	cfun:/errs, plfun:/errs
do	[
		err = formatspace(kept());
		if (!empty(err))
			err = "\nERRORS\n" & format(err,4,4,pagewidth,format);
		else
			err = "";
	]
	
when	cfun:see, plfun:see
do	[	keep();
	]

when	cfun:/see, plfun:/see
do	[	
		see = formatspace(kept());
		if (!empty(see))
			see = "\nSEE ALSO\n" & format(see,4,4,pagewidth,"left");
		else
			see = "";
	]
	
-- vars --

when	vars
do	[	parout(kept());
	]

	
when	/vars
do	[	keep();
	]
	
when	hnvar
do	[	funvar = funvar + 1;
		$0:label = currentlabel & sep & funvar;
		crossdef(cfile, $0:class & ":" & $0:id, $0:label);
		index = index & makeindex("PS Variables",$0:class,$0:id,
			shortlab & sep & funvar);
		keep();
		output("\n" & spaces(indent) & boldbracket($0:id));
		output("\n\n");
		output(spaces(indent));
		output("TYPE: " & $0:type & "\n");
	]

when	hnvar:default
do	[	output(spaces(indent));
		output("DEFAULT: ");
	]
when	hnvar:/default
do	"\n"
	
when	hnvar:dcr
do	[	keep();
	]
when	hnvar:/dcr
do	[	parout(kept());
	]

when	/hnvar
do	[	hnvars = hnvars & "\n{" & $0:label & "!" & $0:id & "}\n\n" &
			kept() & "\n{}\n\n";
		output(hfill(boldbracket($0:id),bbracket($0:label)) & "\n\n");
	]

	
-- lists --

when 	itemize, enum, desc
do	[	par = kept();
		parout(par);
		indent = indent + 4;
		output("\n");
	]

when 	/itemize, /enum, /desc
do	[	indent = indent - 4;
		keep();
	]

when 	item
do	[	output(spaces(indent - 4));
		output($1:label);
		output(spaces(4 - strlen($1:label)));
		keep();
		paroffset = 4;
	]

when	/item
do	[	par = kept();
		parout(par);
		output("\n");
	]

when	dlabel
do	[	keep();
		showingnl = showingnl + 1;
	]

when	/dlabel
do	[	par = kept();
		parout(par); 
		output("\n");
		showingnl = showingnl - 1;
	]

-- tables --

when	table
do	[	par = kept();
		tabnum = tabnum + 1;
		crossdef(cfile,$0:id,section & sep & tabnum);
		parout(par);
		output("\n--- TABLE % ---\n\n",section & sep & tabnum );
	]

when	/table
do	[	output("\n\n--- END TABLE ---\n\n");
		keep();
	]

when 	ttable
do	[	par = kept();
		tabnum = tabnum + 1;
		crossdef(cfile,$0:id,section & sep & tabnum);
		parout(par);
		output("\n--- TABLE % --- ",section & sep & tabnum );
	]

when 	/ttable
do	[	output("\n\n--- END TABLE ---\n\n");
		keep();
	]

when	ttable:caption
do	[	keep();
	]

when	ttable:/caption
do	[	output("%\n\n",kept());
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
		output("\n");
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
			output(bbracket(cref(cfile,ref:id)));
		else if (ref:type == "FN")
			output(cref(cfile,ref:id));
		else if (ref:type == "FIGURE")
			output(bbracket(cref(cfile,ref:id)));
		else if (ref:type == "FUNC")
			output(ref:id & " (" & 
				bbracket(cref(cfile,ref:id)) & ")");
		else if (ref:type == "CFUNC")
			output(ref:id & " (" & 
				bbracket(cref(cfile,ref:id)) & ")");
		else if (ref:type == "PSFUNC")
			output(ref:id & " (" & 
				bbracket(cref(cfile,ref:id)) & ")");
		else if (ref:type == "PLFUNC")
			output(ref:id & " (" & 
				bbracket(cref(cfile,ref:id)) & ")");
		else if (ref:type == "DEF")
			output("%()",cref(cfile,ref:id));
	]

when see:ref
do	" "

-- equations --

when	ineq
do		" \$ "
when	/ineq
do		" \$ "

when	dispeq
do	[	par = kept();
		dispnum = dispnum + 1;
		crossdef(cfile, $0:id, section & sep & dispnum);
		parout(par);
		output("\$\$ (%)\n", section & sep & dispnum);
	]

when	/dispeq
do	[	output("\n\$\$");
		keep();
	]

-- verbatim --


when	verbatim, quote
do	[	par = kept();
		parout(par);
		output("\n\n");
		showingnl = showingnl + 1;
		keep();
	]

when	/verbatim, /quote
do	[	output("\n\n");
		output(kept());
		showingnl = showingnl - 1;
		keep();
	]


-- figures --
when 	figure
do	[	par = kept();
		drawtext = "";
		parout(par);
		output("\n-----------------------------------\n");
		output("--- %\n",slab() & $0:label & flab());
		figtext = figtext & "\n{" & $0:label;
	]

when	figure:caption
do	[	keep();
	]

when	figure:/caption
do	[	
		figure:caption = formatspace(kept());
		figtext = figtext & "!" & figure:caption & "}\n";
	]

when	drawing
do	[	
		if (substring($0:file,0,1) == "/")
			printf("warning: absolute path name in drawing: %\n",$0:file);
		drawtext = $0:file;
	]

when 	/figure
do	[	figtext = figtext & drawtext & "\n{}\n";
		output("--- %\n",$0:caption);
		output("-----------------------------------\n\n");
		keep();
	]


-- footnotes --

when 	fn
do	[	output(slab() & $0:label & flab());
		keep();
	]

when	/fn
do	[	par = format(kept(),0,0,pagewidth,format);
		foots = foots &  "\n" & "{" & $0:label & "!}\n\n" & par 
			& "\n{}\n";
	]

-- glossary --

when	glo
do	[	glosscount = glosscount + 1;
	]

when	glos
do	[	keep();
	]

when	/glos
do	[	glossword = kept();
		output(glossword);
		keep();
	]

when	/glo
do	[	glosses = glosses & glossword & kept() & "\n\n";
	]

-- index --

when	idx
do	[	$0:itext = replace($0:index);
		if ($0:sub) {
			$0:itext = $0:itext & "!" & replace($0:sub);
		}
		if ($0:subsub) {
			$0:itext = $0:itext & "!" & replace($0:subsub);
		}
		-- shorten the label to get rid of initial "Section " --
		index = index & "\\indexentry{" & $0:itext 
			& "}{" & shortlab & "}\n";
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
