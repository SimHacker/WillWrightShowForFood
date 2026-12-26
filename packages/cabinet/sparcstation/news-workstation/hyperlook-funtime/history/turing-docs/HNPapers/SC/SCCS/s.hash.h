h54840
s 00000/00000/00019
d D 1.4 91/06/12 19:40:04 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00004/00001/00015
d D 1.3 91/06/03 12:12:09 tim 3 2
c Graphical working version w/ references
e
s 00000/00000/00016
d D 1.2 91/05/14 23:30:22 tim 2 1
c First graphics version
e
s 00016/00000/00000
d D 1.1 91/05/12 12:13:01 tim 1 0
c date and time created 91/05/12 12:13:01 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

#ifndef TI_HASH
#define TI_HASH
I 3

#define HASHSIZE	211

E 3
struct hash_entry {
	char *name;
	void *object;
	struct hash_entry *link;
};

typedef struct hash_entry hash_entry;

extern void hash_init(hash_entry ***);
extern void *hash_intern(hash_entry **,  char *, void * );

D 3
#endif
E 3
I 3
#endif /*! TI_HASH */
E 3
E 1
