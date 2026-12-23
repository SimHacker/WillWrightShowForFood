/*
 *	Header for the Wire Service functions in TNT 3.0
 *
 *	Note that PdB can't use wiresendsync because it doesn't
 *	define how many results it will return.
 *
 * HISTORY
 * {1}	22-Dec-91  Rafael Bracho (rxb) at home.
 *	Created.
 */

#if (_OWNversion >= 300) && ! defined(_wireservice_)
#define	_wireservice_

operator void	wiresend(any *,nametype,dicttype);
operator any	*PdBwiresendsync(any *,nametype,dicttype) =
		    "dup begin\
			 wiresend\
			 /wireSendSync currentprocess def\
			 wireReturnValue\
			 currentdict dup\
			 /wireSyncProc undef\
			 /wireReturnValue undef\
		    end";

#endif	_wireservice_
