#ifndef _qlalloc_
#define _qlalloc_

/****************************************************************************
 * File:   util/qlalloc.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Quick list memory management
 */

#ifdef DEBUG
#ifndef QLCHECK
#define QLCHECK		/* run time checking */
#endif
#ifndef QLUSE
#define QLUSE		/* statitics on useage */
#endif
#ifndef QLSTAT
#define QLSTAT		/* statistics information */
#endif
#endif

#define qlsize(p)	(((qlheader *)(p))[-1].u.size)

typedef long	qltype;
typedef double	qlaligntype;

struct qlheader {
	union {
		qltype		size;
		qlaligntype	filler;
	} u;
#ifdef QLCHECK
	int	tag;
#endif
};

extern void *qlalloc(qltype bytes);
extern int qlfree(void *p);
extern void qlstatistics();

#ifdef QLSTAT
extern void qlstatic_on(), qlstatic_off();
#else
#define qlstatic_on()
#define qlstatic_off()
#endif

/* _qlalloc_ */
#endif 
