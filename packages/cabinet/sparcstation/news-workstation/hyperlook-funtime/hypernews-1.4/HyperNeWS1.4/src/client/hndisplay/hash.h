
/* Copyright (c) The Turing Institute 1989 */

/* "@(#)hash.h 3.1 3/19/90 Tim Niblett (Turing Institute)"; */

extern hn_any *intern( /* char *, hn_any * */);

#define HN_HASH(s, h)	((void)intern((s), (h)))
#define HN_LOOK(s)	(intern((s), (hn_any *)0))

