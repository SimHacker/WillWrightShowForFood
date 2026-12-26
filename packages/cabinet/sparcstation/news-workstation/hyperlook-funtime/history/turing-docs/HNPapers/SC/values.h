/* %Z%%M% %I% %G% Tim NIblett */

extern char *string_value(Value v);
extern char *unquoted_string_value(Value v);
extern Value new_bool_value(int b);
extern Value new_num_value(FLOAT n);
extern Value new_string_value(char *s);
extern Value new_null_value(void);
extern Value new_err_value(void);
extern int values_differ(Value, Value);
