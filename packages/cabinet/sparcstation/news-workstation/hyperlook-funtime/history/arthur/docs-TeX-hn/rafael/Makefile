

HNHOME=/usr/newsdev/HyperNeWS1.4

go: rafael.ps
	pageview rafael.ps&

rafael.ps : rafael.dvi
	dvips -o rafael.ps rafael.dvi

rafael.dvi: rafael.tex
	latex rafael
