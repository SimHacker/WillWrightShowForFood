/****************************************************************************
 * File:   ambiguous.h
 * Author: Cathy Waite & Tim Niblett, Turing Institute
 * Date:   May 1991
 */ 

#ifndef _ambiguous_
#define _ambiguous_

typedef void ambiguous;

operator ambiguous return1(any a) = "";
operator ambiguous return2(any a, any b) = "";
operator ambiguous return3(any a, any b, any c) = "";
operator ambiguous return4(any a, any b, any c, any d) = "";
operator ambiguous return5(any a, any b, any c, any d, any e) = "";

#endif	_ambiguous_
