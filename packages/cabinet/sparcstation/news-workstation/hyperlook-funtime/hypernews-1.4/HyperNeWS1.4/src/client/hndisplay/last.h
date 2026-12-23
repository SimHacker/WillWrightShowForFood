/* Copyright The Turing Institute 1989 */
/* "@(#)last.h 3.1 3/19/90 Tim Niblett (Turing Institute)"; */

typedef struct	Lastlist {
	char *sec;
	struct Lastlist *next;
	struct Lastlist *prev;
} LastList;

extern void	addlast( /* char * */);
extern char	*removelast();

extern LastList *thelastlist;
extern LastList *thecurrentlast;
