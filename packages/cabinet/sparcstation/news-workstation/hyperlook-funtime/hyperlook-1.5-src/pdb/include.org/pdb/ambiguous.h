/****************************************************************************
 * File:   tnt2.0/ambiguous.h
 * Author: Cathy Waite & Tim Niblet, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ambig_
#define _ambig_

typedef void ambiguous;

operator ambiguous return1(any a) = "";
operator ambiguous return2(any a, any b) = "";
operator ambiguous return3(any a, any b, any c) = "";
operator ambiguous return4(any a, any b, any c, any d) = "";
operator ambiguous return5(any a, any b, any c, any d, any e) = "";

#endif
