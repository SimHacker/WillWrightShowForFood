/* %Z%%M% %I% %G% Tim Niblett */

/* Flexible arrays for cells */

#include <stdio.h>

#define POWER 3
#define SIZE (1 << POWER)

typedef struct flex {
  short size;
  Cell *vals[SIZE][SIZE]
} flex;
