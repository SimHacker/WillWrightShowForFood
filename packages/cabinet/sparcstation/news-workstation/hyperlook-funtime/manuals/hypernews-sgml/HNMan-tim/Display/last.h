/* Copyright The Turing Institute 1989 */
/* "@(#)last.h 1.1 12/2/89 Tim Niblett (Turing Institute)"; */

typedef struct	Lastlist {
	char *sec;
	struct Lastlist *next;
	struct Lastlist *prev;
} LastList;

extern void	addlast( /* char * */);
extern char	*removelast();

extern LastList *thelastlist;
extern LastList *thecurrentlast;
