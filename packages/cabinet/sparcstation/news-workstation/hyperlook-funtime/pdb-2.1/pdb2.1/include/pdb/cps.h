/****************************************************************************
 * File:   cps.h
 * Author: Arthur van Hoff, Turing Institute
 * Date:   May 1991
 *
 * standard cps definitions.
 */

#ifdef _pdb_
#ifndef _cps_operators_
#define _cps_operators_

#include <news.h>

typedef int fixed;
typedef char *cstring;

protected(cdef);

operator void typedprint(int);
operator void typedprint(float);
operator void typedprint(char *);
operator void typedprint(any *) = "{typedprint} forall";

operator void typedprint(int,filetype);
operator void typedprint(float,filetype);
operator void typedprint(char *,filetype);
operator void typedprint(any *, filetype) =
				"exch {1 index typedprint} forall pop";

operator void tagprint(int);
operator void tagprint(int,filetype);
operator void tagprint(int,any *) = "exch tagprint {typedprint} forall";

operator void setfileinputtoken(any,int);
operator void setfileinputtoken(any,int,filetype);
operator any getfileinputtoken(int);
operator any getfileinputtoken(int,filetype);
operator int countfileinputtoken(filetype);

#ifdef _cps_

extern "cps" {
C: #define CPS_tag(t)  		ps_read_tag(t)
C: #define CPS_skip()      	ps_skip_input_value()
C: #define CPS_int(D)\
C:		(pscanf(PostScriptInput,"d",D) == 0)
C: #define CPS_int2(D1,D2)\
C:		(pscanf(PostScriptInput,"dd",D1,D2) == 0)
C: #define CPS_int4(D1,D2,D3,D4)\
C:		(pscanf(PostScriptInput,"dddd",D1,D2,D3,D4) == 0)
C: #define CPS_float(F)\
C:		(pscanf(PostScriptInput,"f",F) == 0)
C: #define CPS_float2(F1,F2)\
C:		(pscanf(PostScriptInput,"ff",F1,F2) == 0)
C: #define CPS_float4(F1,F2,F3,F4)\
C:		(pscanf(PostScriptInput,"ffff",F1,F2,F3,F4) == 0)
C: #define CPS_string(S)\
C:		(pscanf(PostScriptInput,"s",S) == 0)
};

#define user_token(t)	extern "cps" {usertoken t}
#endif

#endif
#endif
