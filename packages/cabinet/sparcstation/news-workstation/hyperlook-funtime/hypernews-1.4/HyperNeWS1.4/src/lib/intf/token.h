
/* "@(#)token.h 3.1 3/19/90 Arthur van Hoff (Turing Institute)"; */


/* "@(#)token.h 3.1 3/19/90 Arthur van Hoff (Turing Institute)"; */

/* define some PostScript tokens */

#define hnps_token(t)   fprintf(PostScript,"%c",0320|(t))

#define hnps_Send()		hnps_token(1)
#define hnps_ShowStack()	hnps_token(2)
#define hnps_HideStack()	hnps_token(3)
#define hnps_FindStack()	hnps_token(4)
#define hnps_FindObject()	hnps_token(5)
#define hnps_PrintClient()	hnps_token(6)
#define hnps_nullarray()	hnps_token(7)
