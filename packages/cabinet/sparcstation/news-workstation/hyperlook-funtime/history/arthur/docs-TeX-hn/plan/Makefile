
TEXINPUTS=.:/users/tim/.TeXinputs:/usr/local/lib/tex/inputs

hn.show: hn.ps
	pageview hn.ps&

hn.ps : hn.dvi
	dvips hn.dvi -o hn.ps

hn.dvi : hn.tex
	latex hn.tex
