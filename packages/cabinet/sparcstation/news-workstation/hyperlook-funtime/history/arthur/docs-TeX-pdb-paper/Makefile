
.KEEP_STATE:

show: main.ps
	pageview main.ps&

main.ps : main.dvi
	dvips main -o main.ps
	
main.dvi : main.tex
	latex main

