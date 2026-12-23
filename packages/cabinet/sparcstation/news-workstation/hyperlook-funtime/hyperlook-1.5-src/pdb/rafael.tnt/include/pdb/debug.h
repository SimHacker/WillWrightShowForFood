/****************************************************************************
 *	Debugging operators.
 *
 * HISTORY
 * {1}	16-May-92  Rafael Bracho (rxb) at home.
 * 	Created.
 */

#ifndef	_debug_operators_
#define	_debug_operators_

typedef struct RefCount		RefCount;

struct RefCount {
	int			TotalRefs, SoftRefs;
};

operator dicttype		debugdict();

/* Available in debugdict */

operator void			objectdump(filetype);
operator RefCount		refcnt(any);
operator void			reffinder(any);
operator void			reffinder(any,boolean);
/* operator ???			pooldump(???);	<== It's in debugdict! */

/* The following are defined in debugdict but I need some documentation! */
#if (_OWNversion_ >= 300) && never
operator		breakpoint
operator		clearbreakpoint
operator		clearerrorbreakpoint
operator		dbxstop
operator		getbreakpoints
operator		getdebugger
operator		geterrorbreakpoints
operator		getprocesses
operator		getprocessgroup
operator		inputqueueblockcount
operator		setbreakpoint
operator		setdebugger
operator		seterrorbreakpoint
operator		verbose
#endif

/*
 * From the Debug package (V1.1 in OpenWindows V3).
 * Note that some of these were available in V2, in debug.ps.
 */

#if (_OWNversion_ >= 300)

operator void			dbgbreakpoint(name);
operator void			dbgregister(name);
operator void			dbgprintf(char *,any *);
operator void			dbgprintf(any *,char *);
operator void			dbgprintf(char *);
operator void			DbgSuspend1();
operator void			DbgResume1();
operator void			DbgSuspend2();
operator void			DbgResume2();

/* Interactive commands (perhaps PdB shouldn't know about them?) */
operator void			dbgstart();
operator void			dbgstop();
operator void			dbgreset();
operator void			dbgbreak(name,dicttype);
operator void			dbgbreak(name,any *);
operator void			dbgbreak(name,dicttype,int);
operator void			dbgbreak(name,any *,int);
operator void			dbgsetbreakstyle(int);
operator int			dbgbreakstyle();
operator void			dbgtrace(name,dicttype);
operator void			dbgtrace(name,any *);
operator void			dbgtrace(name,dicttype,int);
operator void			dbgtrace(name,any *,int);
operator void			dbgtracesupers(name,dicttype,int);
operator void			dbgtracesupers(name,dicttype);
operator void			dbgtraceclass(dicttype);
operator void			dbgtraceclass(dicttype,int);
operator void			dbgtracesubclasses(name,dicttype,int);
operator void			dbgtracesubclasses(name,dicttype);
operator void			dbgtracesuperclasses(name,dicttype,int);
operator void			dbgtracesuperclasses(name,dicttype);
operator void			dbgsnap();
operator void			dbglistsnaps();
operator void			dbgdeletesnap(name);
operator void			dbgdelete(int);
operator void			dbgps();
operator void			dbglistbreaks();
operator void			dbgsetpsformat(char *);
operator char			*dbgpsformat();
operator void			dbgsetkeepzombies(boolean);
operator boolean		dbgkeepzoombies();
operator void			dbgcleanzombies();
operator void			dbgcontproc(int);
operator void			dbgcont();
operator void			dbgenterproc(int);
operator void			dbgenter();
operator void			dbgexit();
operator void			dbgkillproc(int);
operator void			dbgkill();
operator void			dbgnextproc(int);
operator void			dbgnext();
operator void			dbgstepproc(int);
operator void			dbgstep();
operator void			dbgstepupproc(int,int);
operator void			dbgstepup(int);
operator void			dbgsuspendproc(int);
operator void			dbgsuspend();
operator void			dbgwhereproc(int);
operator void			dbgwhere();
operator void			dbgstackproc(int);
operator void			dbgstack();
operator any			dbgexecproc(any,int);
operator any			dbgexec(any);
operator processtype		*dbgproc(int);
operator void			dbgerrors();
operator void			dbgcatch(name);
operator void			dbgpass(name);
operator void			dbgunstopped(name);
operator void			dbgopenlog(char *);
operator void			dbgversion();
operator void			dbghelp();
operator void			dbgtopic(name);

#endif

/* From eventlog.ps */

operator filetype		currenteventlogfile();
operator void			eventlog(boolean);
operator void			eventlogfile(filetype);
operator void			eventlogfile(nulltype);

#endif	_debug_operators_

