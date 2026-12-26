#ifndef _frame_
#define _frame_

/****************************************************************************
 * File:   incl/frame.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * Stack frame data structure.
 */

#define FRAMESIZE	128
#define FRAMESIZ	(FRAMESIZE>>5)

#define in(f,v)		((f).data[(v)>>5] & (1L<<((v) & 037)))
#define add(f,v)	((f).data[(v)>>5] |= (1L<<((v) & 037)))
#define sub(f,v)	((f).data[(v)>>5] &= ~(1L<<((v) & 037)))

typedef struct frame frame;
struct frame {
	unsigned long data[FRAMESIZ];
};

extern frame empty;
extern frame and(frame f1, frame f2);
extern frame or(frame f1, frame f2);

extern frame frame_add(identifier *id, frame f);
extern frame frame_sub(identifier *id, frame f);
extern frame frame_set(frame out, int d, frame in);
extern frame frame_get(identifier *id, frame out, int d, frame f);
extern frame frame_put(identifier *id, frame out, int d, frame f);
extern frame first_frame(int argc);

#ifdef DEBUG
extern void list_frame(FILE *,frame f);
#endif

#endif
