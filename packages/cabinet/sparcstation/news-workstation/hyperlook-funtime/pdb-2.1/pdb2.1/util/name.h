#ifndef _name_
#define _name_

/****************************************************************************
 * File:   util/name.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Names are hashed strings, two name pointers can be compared
 * directly for equallity. A char pointer and a name pointer can
 * be interchanged.  
 */

#define namelen(p)	((int)(((_name *)(p))[-1]).len)

#define s2nm(s)		str2nm(s,sizeof(s) - 1)
#define str2name(s)	str2nm(s,strlen(s))

typedef struct _name {
	struct _name 	*next;		/* collision pointer */
	unsigned short	len;		/* the length of the string */
} _name;

typedef char name;

extern name *str2nm(char *str, int len);

typedef struct nmhash nmhash;

#define del_nmhash(tab)		((tab) ? DELETE(tab) : 0)
#define find_nmhash(tab,nm)	((tab) ? _find_nmhash(tab,nm) : 0)
#define add_nmhash(tab,key,val)	_add_nmhash(&(tab),key,val)

extern nmhash *new_nmhash(int size);
extern void _add_nmhash(nmhash **tab, name *key, void *val);
extern void *_find_nmhash(nmhash *tag, name *key);

/* _name_ */
#endif
