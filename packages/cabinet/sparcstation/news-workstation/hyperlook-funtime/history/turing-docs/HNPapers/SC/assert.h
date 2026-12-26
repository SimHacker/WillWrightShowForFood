/* %Z%%M% %I% %G% Tim NIblett */

#ifndef _tim_assert_
#define _tim_assert_

# ifndef NDEBUG
# define _assert(ex)	{if (!(ex)){(void)fprintf(stderr,"Assertion failed: file \"%s\", line %d\n", __FILE__, __LINE__);exit(1);}}
# define assert(ex)	_assert(ex)
# else
# define _assert(ex)
# define assert(ex)
# endif

#endif _tim_assert_
