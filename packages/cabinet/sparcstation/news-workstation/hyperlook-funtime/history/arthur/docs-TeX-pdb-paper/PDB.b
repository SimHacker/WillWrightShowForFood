
PostScript Done Better?
-----------------------
An Ansi-C alternative to PostScript.

In April's BYTE magazine there was a article on scripting languages called
"Script Languages: The BASIC of the 1990s?" (page 244). It discusses the scripting
of systems like: HyperCard2.0, SuperCard1.5, Spinnaker Plus2.0, Spinnaker for
Windows and ToolBook 1.0. No mention of HyperNeWS or even NeWS.

PostScript (in NeWS) is apparently not considered to be a serious scripting 
language. I have to disagree. Most HyperNeWS users have been using PostScript
succesfully as a scripting language for their stackware. The big problem is
the postfix notation and the overall lack of strucuture that makes PostScript hard
to crack for a first time user. It appears to be unlike anything you have seen
before and only the toughest hackers know that it has some similarities with FORTH.
Don't misunderstand me, I have been programming PostScript for 4-5 years now
and I love it. However, I think that it is not suitable as a scripting language 
for first time users.

To make HyperNeWS easier to program I have been working on an alternative
language for HyperNeWS scripts. The language is called PdB. The name
is from the phrase "Pure Dead Brilliant" (thanks Danny).  The syntax and 
semantics are very much like ansi-C. Scripts written in PdB get translated 
into PostScript by the PdB compiler. The compiler is clever and produces
good PostScript code. The code produced is good enough that we have decided 
to use PdB as an implementation language for HyperNeWS version 2! Here are some 
of design goals:

1) The syntax and semantics of the language should be as close to 
   Ansi-C as possible, so that many programmers will be able to
   understand and write PdB programs.
2) The generated PostScript code must be very efficient. It must be good 
   enough to convince even the most addicted PostScript hacker (like me).
3) PdB programs must be able to use all PostScript operators. All the powerful
   PostScript constructs can be used in PdB programs.

As an example I have included the well known (and very inefficient) bubblesort 
algorithm. Any C programmer will be able to read and understand the following code:

	void bubblesort(int *a)
	{
		int i, j;

		for (i = length(a)-1 ; i > 1 ; i--)
			for (j = 0 ; j < i ; j++)
				if (a[j] > a[j+1]) {
					int x = a[j+1];
					a[j+1] = a[j];
					a[j] = x;
				}
	}

While even PostScript programmers will have a hard time reading this:

	/bubblesort {
		% int * --
		dup length 1 sub -1 2 {
			0 1 3 -1 roll 1 sub {
				2 copy get 2 index 2 index 1 add get gt {
					2 copy 1 add get exch 2 index
					1 index 1 add 4 index 3 index
					get put
					2 index exch 3 -1 roll put
				} {pop} ifelse
			} for
		} for
		pop  
	} def


The above code is the actual code produced by the PdB compiler (no cheating). Even
if you are a good PostScript programmer you will have a hard time doing better than
that! With PdB it has become possible to generated good PostScript code
without having to be a good PostScript programmer.

I think that HyperNeWS with PdB as a scripting language deserves a place in the
BYTE article mentioned above. PdB will help to make HyperNeWS a more professional 
system which is programmable in a language which is understood by more people 
than for example HyperTalk (HyperCard's scripting language).

PdB is currently under development and will be part of HyperNeWS version 2.
We are also discussing the possibility of SUN distributing PdB as part of the 
OpenWindows release. For more information please contact arthur@turing.ac.uk.

Arthur van Hoff
The Turing Institute
