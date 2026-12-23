
/* Copyright (c) The Turing Institute 1989 */

/* "@(#)hnutils.h 3.1 3/19/90 Tim Niblett (Turing Institute)"; */

extern hn_any *hn_new_textmess(/* int */);
extern char *hn_get_text_line(/* hn_any * */);
extern int hn_set_text_line(/* hn_any *, char * */);
extern void object_registration(/* hn_any **, int, char *, char * */);
extern char *hn_text_line(/* int, hn_any * */);
extern hn_any *hn_array_arg(/* int, hn_any * */);
extern hn_any *hn_make_text(/* char ** */);


struct hn_objreg {
	hn_type type;
	char *name;
};
