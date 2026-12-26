#include <util.h>
#include <ident.h>
#include <frame.h>
#include <context.h>
#include <expr.h>
#include <func.h>

/****************************************************************************
 * File:   func/frame.c
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * A frame is a snapshot of the PostScript stack. It defines which
 * local variables are currently on the stack. The order in which
 * the local variables may occur on the stack is fixed. A frame is
 * a bitset (one bit per local variable).
 *
 * The stack contains (bottom to top):
 *
 *	top of stack
 *	-- temporary values
 *	-- local variable values
 *	-- values belonging to calling functions
 *	bottom of stack
 *
 * To access a local variable value you have to know 2 things. 
 * 1) How many temporary values there are. This value is computed
 *    by the code generator and is generally called 'd' (for depth).
 * 2) Which local variables are currently alive (on the stack). This
 *    is called the 'frame'.
 *
 * NOTE: The global variable 'offset' contains the total number of local
 * variables in the current context (it is incremented as new ones are
 * added).
 *
 */

frame empty;

/*********************************************************************
 * Operations on frames
 */

frame and(frame f1, frame f2)
{
	register int i;
	for (i = FRAMESIZ ; i-- ;) f1.data[i] &= f2.data[i];
	return f1;
}

frame or(frame f1, frame f2)
{
	register int i;
	for (i = FRAMESIZ ; i-- ;) f1.data[i] |= f2.data[i];
	return f1;
}

/*********************************************************************
 * Return the first frame of a function. This frame contains all
 * arguments to the function.
 */

frame first_frame(int argc)
{
	frame f;
	int i;

	for (f = empty, i = 0 ; i < argc ; i++) add(f,i);
	return f;
}

/*********************************************************************
 * Given a depth and a frame compute the offset of a variable
 */

static int frame_offset(identifier *id, int d, frame f)
{
	int off, i;

	for (off = 0, i = (ctx->offset-1) ; i > id->offset ; i--)
		if (in(f,i)) off++;
	return off + d;
}

/*********************************************************************
 * Add an identifier to the frame
 */

frame frame_add(identifier *id, frame f)
{
	if (id->id.type->real->flags & t_struct) {
		for (id = id->collision ; id ; id = id->collision)
			add(f,id->offset);
	} else
		add(f,id->offset);
	return f;
}

/*********************************************************************
 * Take an identifier out of the frame
 */

frame frame_sub(identifier *id, frame f)
{
	if (id->id.type->real->flags & t_struct) {
		for (id = id->collision ; id ; id = id->collision)
			sub(f,id->offset);
	} else
		sub(f,id->offset);
	return f;
}

/*********************************************************************
 * Given a depth and a frame GET the value of a local variable. 
 * If 'kill' is true it is the last time you can get the value
 * of the variable since its value will be killed.
 */

frame frame_get(identifier *id, frame out, int d, frame f)
{
	identifier *p;
	int off, n, m;

#ifdef DEBUG
	if (debug) {
		fprintf(stderr,"frame_get(%s,<",id->id.nm);
		list_frame(stderr,out);
		fprintf(stderr,">,%d,<",d);
		list_frame(stderr,f);
		fprintf(stderr,">)\n");
	}
#endif

	if (id->id.type->real->flags & t_struct) {
		for (p = id->collision, m = n = 0 ; p ;
					p = p->collision, n++) {
			if (!in(f,p->offset))
				report(HERE,292,p->id.nm);
			if (!in(out,p->offset)) m++;
		}
		if (n == m) {
			off = frame_offset(id,d,f);
			oprintf("%d %d roll ",off+1,-n);
			f = frame_sub(id,f);
		} else {
			for (p = id->collision, n = 0 ; p ; 
					p = p->collision, n++)
				f = frame_get(p,out,d+n,f);
		}
	} else if (in(f,id->offset)) {
		off = frame_offset(id,d,f);
		if (in(out,id->offset))
			oprintf("%d index ",off);
		else {
			oprintf("%d -1 roll ",off+1);
			f = frame_sub(id,f);
		}
	} else
		report(HERE,292,id->id.nm);
	return f;
}

/*********************************************************************
 * Given a depth and a frame assign a new value to a local variable. 
 */

static frame frame_put0(identifier *id, frame out, int d, frame f, int n)
{
	if (id) {
		f = frame_put0(id->collision,out,d,f,n-1);
		f = frame_put(id,out,(d - n) + 1,f);
	} 
	return f;
}

frame frame_put(identifier *id, frame out, int d, frame f)
{
	identifier *p;
	int off, n;

#ifdef DEBUG
	if (debug) {
		fprintf(stderr,"frame_put(%s,<",id->id.nm);
		list_frame(stderr,out);
		fprintf(stderr,">,%d,<",d);
		list_frame(stderr,f);
		fprintf(stderr,">)\n");
	}
#endif

	if (id->id.type->real->flags & t_struct) {
		for (p = id->collision, n = 0 ; p ; p = p->collision, n++)
			if (in(f,p->offset)) {
				off = frame_offset(p,d,f);
				oprintf("%d -1 roll pop",off+1);
				f = frame_sub(p,f);
			}
		f = frame_put0(id->collision,out,d,f,n);
	} else {
		off = frame_offset(id,d,f);
		if (in(f,id->offset)) {
			oprintf("%d -1 roll pop ",off+1);
			f = frame_sub(id,f);
		} 
		if (in(out,id->offset)) {
			oprintf("%d 1 roll ",off);
			f = frame_add(id,f);
		} else
			oprintf("pop ");
	}
	return f;
}

/*********************************************************************
 * Given a current frame 'in' a depth and a target frame 'out'. Kill
 * all values wich are no longer needed.
 */

frame frame_set(frame out, int d, frame in)
{
	identifier *id;

	for (id = ctx->idents ; id ; id = id->next)
		if ((id->storage == store_local) &&
		    in(in,id->offset) && (!in(out,id->offset))) {
			in = frame_get(id,out,d,in);
			oprintf("pop ");
		}
	return in;
}


/*********************************************************************
 * Print the content of a frame.
 */

#ifdef DEBUG
void list_frame(FILE *fp, frame f)
{
	identifier *id;
	int i, n;

	for (n = i = 0 ; i < ctx->offset ; i++)
		if (in(f,i)) {
			for (id = ctx->idents ; id ; id = id->next) {
				if (id->storage == store_local) {
					if (id->id.type->real->flags & t_struct)
						break;
					if (id->offset != i)
						break;
					if (n++) fprintf(fp,",");
					fprintf(fp,"%s",id->id.nm);
				}
			}
		}
}
#endif
