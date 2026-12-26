h57093
s 00000/00000/00010
d D 1.4 91/06/12 19:40:08 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00000/00000/00010
d D 1.3 91/06/03 12:12:13 tim 3 2
c Graphical working version w/ references
e
s 00000/00000/00010
d D 1.2 91/05/14 23:30:27 tim 2 1
c First graphics version
e
s 00010/00000/00000
d D 1.1 91/05/12 12:13:04 tim 1 0
c date and time created 91/05/12 12:13:04 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

extern char *string_value(Value v);
extern char *unquoted_string_value(Value v);
extern Value new_bool_value(int b);
extern Value new_num_value(FLOAT n);
extern Value new_string_value(char *s);
extern Value new_null_value(void);
extern Value new_err_value(void);
extern int values_differ(Value, Value);
E 1
