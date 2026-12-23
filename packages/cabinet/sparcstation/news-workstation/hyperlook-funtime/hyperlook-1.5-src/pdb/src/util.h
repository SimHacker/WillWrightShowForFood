#ifndef _util_
#define _util_

operator void promote(nametype,any);
operator void fill(any) = "SetColor fill";
operator void stroke(any) = "SetColor stroke";

operator boolean pointinrect(float,float,float,float,float,float) =
	"pointinrect?";
operator boolean arraycontains(any *,any) = "arraycontains?";
operator boolean arraycontains(char *,any) = "arraycontains?";
operator int arrayindex(any *,any) = "arrayindex not {-1} if";
operator int arrayindex(char *,any) = "arrayindex not {-1} if";
operator any *arraydelete(any *,int) = "exch dup length array copy exch arraydelete";
operator int *arraydelete(int *,int) = "exch dup length array copy exch arraydelete";
operator int *sort(int *) = "{gt} quicksort";
operator char *sort(char *) = "{gt} quicksort";

operator boolean modifierdown(eventtype,nametype) = 
	"/modifierdown? ClassKeyboard send exch pop";

/* interval operations */
operator char *interval(char *,int,int) = "
	exch 2 index length min
	dup 3 index length exch sub
	3 -1 roll min getinterval
";
operator char *tail(char *,int) = "
	1 index length min
	1 index length 1 index sub getinterval
";
operator char *head(char *,int) = "
	1 index length min 0 exch getinterval
";
operator char *shorter(char *,int) = "
	0 exch 2 index length exch sub 0 max getinterval
";

/* other useful operations */
operator float strwidth(char *s) = "stringwidth pop";
operator float chwidth(int c) = "( ) dup 0 4 -1 roll put stringwidth pop";
operator float frac(float) = "dup floor sub";

#endif
