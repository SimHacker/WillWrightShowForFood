#include <stdio.h>
#include <sys/types.h>
#include <util.h>

/****************************************************************************
 * File:   util/qlalloc.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Quick list allocation. Version 2.0
 * based on the algorithm by Charles B. Weinstock and William A. Wulf.
 * 
 * If QLCHECK is defined extra checks are performed at run time.
 * If QLSTAT is defined global statistics are kept on the use of memory
 * If QLUSE is defined statistics on individual block sizes are kept.
 */

extern caddr_t sbrk(int);

#define qlblocksize	(1024*16)
#define qlminheapsize	(qlmax * 4)
#define	qlmax		1536

#define qlalign		((qltype)sizeof(struct qlheader))
#define	qlmin		qlalign

#ifdef QLCHECK
#define	qlcheckused	-123456
#define	qlcheckfree	654321
#define qlstarttag(p)	((p)->head.tag)
#define qlendtag(p)	(*((int *)((char *)&(p)->next + (p)->head.u.size)))
#define qlextra		((qltype)(sizeof(struct qlheader) + sizeof(int)))
#else
#define qlextra		((qltype)sizeof(struct qlheader))
#endif 

#ifdef QLUSE
static int qluse_alloc[qlmax/qlalign];
static int qluse_free[qlmax/qlalign];
static int qluse_misc_alloc = 0;
static int qluse_misc_free = 0;
#endif QLUSE

struct qlblock {
	struct qlheader	head;
	struct qlblock	*next;
};

#ifdef QLSTAT
int qlheapmem = 0;
int qlusedmem = 0;
int qlfreemem = 0;
int qlstaticmem = 0;
#endif

static struct qlblock *qllist[qlmax/qlalign];
static struct qlblock *qlmisc = 0;
static qltype qlheapsize = 0;
static char *qlheap = 0;

/***************************************************************************
// Allocate a block of memory.
*/

void *qlalloc(register qltype bytes)
{
	register struct qlblock *nw, **p, **fit;

	/* allocate aligned number of bytes */
	if (bytes <= qlmin) 
		bytes = qlmin;
	else
		bytes = (bytes + (qlalign -1)) & (~(qlalign-1));

	if (bytes < qlmax) {
#ifdef QLUSE
		qluse_alloc[bytes/qlalign]++;
#endif

		/* allocate from qllists (if possible) */
		p = &qllist[bytes/qlalign];
		nw = *p;
		if (nw) {
			*p = nw->next;
#ifdef QLSTAT
			qlfreemem -= bytes;
#endif
			goto ready;
		} 

		/* allocate a new block from the qlheap */
		if ((bytes + qlextra) > qlheapsize) {

			if (qlheapsize >= (qlmin + qlextra)) {
				/* free remaining heap space */
				nw = (struct qlblock *)qlheap;
				nw->head.u.size = qlheapsize - qlextra;
#ifdef QLSTAT
				qlusedmem += qlheapsize - qlextra;
#endif
#ifdef QLCHECK
				qlstarttag(nw) = qlendtag(nw) = qlcheckused;
#endif
#ifdef QLUSE
				qluse_alloc[(qlheapsize - qlextra)/qlalign]++;
#endif
				qlfree(&nw->next);
			}

			/* check if the largest block on the misc list */
			/* is big enough to serve as heap space. */
			if (qlmisc && (qlmisc->head.u.size >= qlminheapsize)) {
#ifdef QLSTAT
				qlfreemem -= qlmisc->head.u.size;
#endif
				qlheapsize = qlmisc->head.u.size + qlextra;
				qlheap = (char *)qlmisc;
				qlmisc = qlmisc->next;
			} else {
				if (!(qlheap = 
					(char *)malloc((unsigned)qlblocksize)))
					return 0;
				qlheapsize = qlblocksize;
#ifdef QLSTAT
				qlheapmem += qlblocksize;
#endif
			}
		}

		nw = (struct qlblock *)qlheap;
		nw->head.u.size = bytes;
		qlheap += bytes + qlextra;
		qlheapsize -= bytes + qlextra;
		goto ready;
	} 
#ifdef QLUSE
	qluse_misc_alloc++;
#endif

	/* allocate from misc list */
	p = &qlmisc;
	fit = 0;
	while (*p && ((*p)->head.u.size > bytes))
		p = &(*(fit = p))->next;

	nw = *p;
	if (nw && (nw->head.u.size == bytes)) {
		/* a perfect fit */
		*p = nw->next;
#ifdef QLSTAT
		qlfreemem -= bytes;
#endif
		goto ready;
	} 

	if (fit && (nw = *fit) && ((nw->head.u.size >> 1) < bytes)) {
		/* this block fits also */
		*fit = nw->next;
#ifdef QLSTAT
		qlfreemem -= nw->head.u.size;
#endif
		goto ready;
	} 

	if ((bytes + qlextra) <= qlheapsize) {
		/* take it of the heap */
		nw = (struct qlblock *)qlheap;
		nw->head.u.size = bytes;
		qlheap += bytes + qlextra;
		qlheapsize -= bytes + qlextra;
		goto ready;
	} 

	/* allocate a new block of the required size */
	if (!(nw = (struct qlblock *)malloc((unsigned)(bytes + qlextra))))
		return 0;
	nw->head.u.size = bytes;
#ifdef QLSTAT
	qlheapmem += bytes + qlextra;
#endif

ready:
	/* erase the new block */
#ifdef QLCHECK
	qlstarttag(nw) = qlendtag(nw) = qlcheckused;
#endif
#ifdef QLSTAT
	qlusedmem += nw->head.u.size;
#endif
	bzero((char *)&nw->next,bytes);
	return (void *)&nw->next;
}

/****************************************************************************
// Free a block allocated using qlalloc.
*/

int qlfree(register void *p)
{
	register struct qlblock *q;
	register bytes;
	register struct qlblock **r;

	if (!p)
		return 0;

	q = (struct qlblock *)(&((struct qlheader*)p)[-1]);
	bytes = q->head.u.size;

#ifdef QLCHECK
	if (qlstarttag(q) == qlcheckfree) {
		fprintf(stderr,"qlcheck: freeing free block\n");
		abort();
	}
	if ((qlstarttag(q) != qlcheckused) || (qlendtag(q) != qlcheckused)) {
		fprintf(stderr,"qlcheck: freeing invalid block\n");
		abort();
	}
	qlstarttag(q) = qlendtag(q) = qlcheckfree;
#endif
	if (bytes < qlmax) {
#ifdef QLUSE
		qluse_free[bytes/qlalign]++;
#endif
		r = &qllist[bytes/qlalign];
	} else {
#ifdef QLUSE
		qluse_misc_free++;
#endif
		r = &qlmisc;
		while (*r && ((*r)->head.u.size > bytes))
			r = &(*r)->next;
	}
	q->next = *r;
	*r = q;
#ifdef QLSTAT
	qlfreemem += bytes;
	qlusedmem -= bytes;
#endif
	return 1;
}

#ifdef QLSTAT

static int qlstatic_mem = 0;
static int qlstatic_depth = 0;

void qlstatic_on()
{
	if (qlstatic_depth++ <= 0)
		qlstatic_mem = qlusedmem;
}

void qlstatic_off()
{
	if (--qlstatic_depth <= 0)
		qlstaticmem += (qlusedmem - qlstatic_mem);
}

#endif
/****************************************************************************
// Output some statistics.
*/

void qlstatistics()
{
#ifdef QLUSE
	register struct qlblock *p = qlmisc;
	int n;
#endif
	extern end;

	fprintf(stderr,"[");
#ifdef QLSTAT
	if (qlstatic_depth)
		fprintf(stderr,"static mode, ");
	fprintf(stderr,"used %ld, static %ld, free %ld, heap %ld, ",
		qlusedmem - qlstaticmem,qlstaticmem,qlfreemem,qlheapmem);
#endif
	fprintf(stderr,"data %ldk, process %ldk]\n",
		(((int)sbrk(0) - (int)&end) + 1023) / 1024,
		((int)sbrk(0) + 1023) / 1024);
#ifdef QLUSE
	fprintf(stderr,"[usage:\n");

	for (n = 0 ; n < (qlmax / qlalign) ; n++)
		if (qluse_alloc[n] || qluse_free[n])
			fprintf(stderr,"%4ld: %6ld - %6ld = %6ld\n",
				n * qlalign, qluse_alloc[n],
				qluse_free[n], qluse_alloc[n] - qluse_free[n]);

	fprintf(stderr,"misc: %6ld - %6ld = %6ld\n",
		qluse_misc_alloc, qluse_misc_free,
		qluse_misc_alloc - qluse_misc_free);

	for (; p ; p = p->next)
		fprintf(stderr,"%d%s",p->head.u.size,p->next ? ", " : "\n");
	
	fprintf(stderr,"]\n");
#endif
}
