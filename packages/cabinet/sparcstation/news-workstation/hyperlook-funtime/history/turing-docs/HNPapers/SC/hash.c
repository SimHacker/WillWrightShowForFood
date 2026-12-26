/* %Z%%M% %I% %G% Tim NIblett */

#include <stdio.h>
#include <string.h>
#include <malloc.h>
#include "assert.h"
#include "hash.h"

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

