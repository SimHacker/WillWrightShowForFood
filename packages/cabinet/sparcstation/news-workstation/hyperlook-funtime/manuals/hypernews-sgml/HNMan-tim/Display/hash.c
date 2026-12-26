/* Copyright (c) The Turing Institute 1989 */

#ifndef lint
static char sccsid[] = "@(#)hash.c 1.2 7/29/89 Tim Niblett (Turing Institute)";
#endif lint

#include <stdio.h>
#include <string.h>
#include <hypernews.h>
#include <malloc.h>

/* Hash table access to hn_any objects from names */

/*
 * In general we might want to access by two keys
 * the stack and the name.  I have implemented a
 * single key lookup, in the hope that it will be
 * adequate.
 * It should also be noted that you can't delete entries
 * from the table.  This would be necessary if you wanted
 * a hook-up to HyperNeWS which contained dynamic info.
 * about objects.
 */

/* Should be a power of 2 */
#define HASHSIZE	128

typedef struct entry {
	char *name;
	hn_any *object;
	struct entry *link;
} entry;

static entry *hashtable[HASHSIZE];

static int hash(s)
register char *s;
{
	register int h = 0;

	while (*s)
		h += *s++;
	return(h & (HASHSIZE-1));
}

hn_any *intern(s, e)
register char *s;
hn_any *e;
{
        register int h;
	register entry *p;
	char *strcpy();
 
 	h = hash(s);
	p =  hashtable[h];
	while (p != NULL)
		if (strcmp(s, p->name) == 0)
		 	return(p->object);
		 else
			p = p -> link;
	p = (entry *)malloc((unsigned)sizeof(entry));
  	p->name = (char *)malloc((unsigned)(strlen(s) + 1));
	strcpy(p->name, s);
	p->object=e;
	p->link = hashtable[h];
	hashtable[h] = p;
	return(p->object);
}

void hash_init()
{
	register int i;

	for (i = 0; i < HASHSIZE; i++)
		hashtable[i] = (entry *)0;
}
