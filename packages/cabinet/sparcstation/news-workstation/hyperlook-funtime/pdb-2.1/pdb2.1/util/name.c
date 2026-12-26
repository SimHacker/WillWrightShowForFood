#include "util.h"
#include "name.h"

/****************************************************************************
 * File:   util/name.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Hased names.
 * A name is a hashed string. Two identical strings are mapped to
 * the same name. It is therefore allowed to compare name pointers
 * directly for equality.
 *
 * A name pointer points to the beginning of the string data and
 * it is therefore allowed to use it wherever you can use a string pointer.
 *
 * The nmhash data struture is a generic hashing mechanism to
 * map names to values.
 */

/****************************************************************************
 * The hash table data structure.
 */

#ifndef NMHASHSIZ
#define NMHASHSIZ	1093
#endif

struct nmhash {
	short	siz;
	short	nr;
	struct nmhash_entry {
		name	*key;
		void	*value;
	} data[1];
};

static _name *hash[NMHASHSIZ];

/****************************************************************************
 * Convert a string to a name
 */

name *str2nm(register char *str, register int len)
{
	register unsigned long h;
	register int n;
	register char *p;
	register _name **q, *nw;

	for (p = str, h = 0, n = len ; n-- ; h = (h>>24) ^ ((h<<8) | *p++));
	for (q = &hash[h % NMHASHSIZ] ; *q && ((int)(*q)->len < len) ;
				q = &(*q)->next);
	for (; *q && ((*q)->len == len) ; q = &(*q)->next)
		if (!cmpbytes((*q) + 1,str,len))
			return (name *)(*q + 1);

	qlstatic_on();
	nw = (_name *)ALLOC(sizeof(_name) + len + 1);
	nw->next = *q;
	nw->len = (short)len;
	copybytes(p = (char *)(nw + 1),str,len);
	p[len] = '\0';
	*q = nw;
	qlstatic_off();
	return (name *)p;
}

/****************************************************************************
 * A table of names.
 */

nmhash *new_nmhash(int siz)
{
	nmhash	*tab;

	siz = max(siz<<1,64);

	tab = (nmhash *)ALLOC(sizeof(nmhash) + 
		((siz-1) * sizeof(struct nmhash_entry)));
	tab->siz = siz;
	return tab;
}

#define hashnm(nm)	(((unsigned long)nm)>>3)

void *_find_nmhash(register nmhash *tab, register name *key)
{
	register struct nmhash_entry *p = &tab->data[hashnm(key) % tab->siz];

	while (p->key && (p->key != key))
		if (--p < tab->data)
			p = &tab->data[tab->siz-1];

	return p->value;
}

void _add_nmhash(register nmhash **tab, register name *key, void *value)
{
	register nmhash *t = *tab ? *tab : (*tab = new_nmhash(0));
	register struct nmhash_entry *p = &t->data[hashnm(key) % t->siz];

	while (p->key && (p->key != key))
		if (--p < t->data)
			p = &t->data[t->siz-1];

	if ((!p->key) && (++t->nr >= t->siz)) {
		register int n = t->siz;

		*tab = new_nmhash(t->siz);
		while (n--)
			if (t->data[n].key)
				_add_nmhash(tab,t->data[n].key,
					t->data[n].value);
		del_nmhash(t);
		_add_nmhash(tab,key,value);
	} else {
		p->key = key;
		p->value = value;
	}
}
