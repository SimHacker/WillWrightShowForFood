h05865
s 00000/00000/00094
d D 1.4 91/06/12 19:39:50 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00002/00009/00092
d D 1.3 91/06/03 12:11:56 tim 3 2
c Graphical working version w/ references
e
s 00000/00000/00101
d D 1.2 91/05/14 23:30:09 tim 2 1
c First graphics version
e
s 00101/00000/00000
d D 1.1 91/05/12 12:12:50 tim 1 0
c date and time created 91/05/12 12:12:50 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

#include <stdio.h>
#include <string.h>
#include <malloc.h>
#include "assert.h"
I 3
#include "hash.h"
E 3

#define ALLOC(n)	(malloc((unsigned long)(n)))
/* Hash table access to object  pointers from names */

/*	These hash tables can be used to look objects up
 *	and insert objects, but objects once inserted
 *	cannot be deleted.  The hash function used is
 *	described in "Compilers.  Principles, tools and techniques"
 *	by Aho, Sethi and Ullman (Addison Wesley 1986), pages 435-7.
 *	It has been shown to work well in a realistic set of
 *	environments.
 *
 *	USAGE:
 *
 *	void hash_init(&table)
 *	hash_entry **table;
 *
 *	Create a new hash table
 *	
 *	void *hash_intern(table, string, object)
 *	hash_entry **table;
 *	char *string;
 *	void *object;
 *
 *	If object is non-null add it to the table.  If the key
 *	is already there, the existing object is returned and
 *	no action is taken.  If the key isn't there and the object 
 *	is non-null, the object is added to the table under the key.
 *	If the object is null, and the key isn't present null is
 *	returned.  This allows a key to be looked for.
 */

D 3
/* Should be a power of 2 */
#define HASHSIZE	211
E 3

D 3
typedef struct hash_entry {
	char *name;
	void *object;
	struct hash_entry *link;
} hash_entry;


E 3
static int hash(s)
register char *s;
{
	register unsigned h = 0, g;


	while (*s) {
		h = (h << 4) + (*s++);
		if (g = h&0xF0000000) {
			h ^= (g >> 24);
			h ^= g;
		}
	}
	return(h % HASHSIZE);
}

void *hash_intern(hashtable, s, e)
hash_entry **hashtable;
register char *s;
void *e;
{
        register int h;
	register hash_entry *p;
 
	assert(*s)
 	h = hash(s);
	p =  hashtable[h];
	while (p)
		if (!strcmp(s, p->name))
		 	return(p->object);
		 else
			p = p -> link;
	if (e) {
		p = (hash_entry *)ALLOC(sizeof(hash_entry));
		p->name = (char *)ALLOC((strlen(s) + 1));
		strcpy(p->name, s);
		p->object=e;
		p->link = hashtable[h];
		hashtable[h] = p;
		return(p->object);
	}
	else	return(0);
}

void hash_init(hashtable)
hash_entry ***hashtable;
{
	register int i;
	
	*hashtable = (hash_entry **)ALLOC((sizeof(hash_entry *)*HASHSIZE));
	for (i = 0; i < HASHSIZE; i++)
		(*hashtable)[i] = (hash_entry *)0;
}
I 3

E 3
E 1
