/* %Z%%M% %I% %G% Tim NIblett */

#ifndef TI_HASH
#define TI_HASH

#define HASHSIZE	211

struct hash_entry {
	char *name;
	void *object;
	struct hash_entry *link;
};

typedef struct hash_entry hash_entry;

extern void hash_init(hash_entry ***);
extern void *hash_intern(hash_entry **,  char *, void * );

#endif /*! TI_HASH */
