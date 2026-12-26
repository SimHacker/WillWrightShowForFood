
/* Copyright (c) The Turing Institute 1989 */

/* "@(#)hash.h 1.2 7/29/89 Tim Niblett (Turing Institute)"; */

extern void hash_init();
extern hn_any *intern( /* char *, hn_any * */);

#define HN_HASH(s, h)	((void)intern((s), (h)))
#define HN_LOOK(s)	(intern((s), (hn_any *)0))

