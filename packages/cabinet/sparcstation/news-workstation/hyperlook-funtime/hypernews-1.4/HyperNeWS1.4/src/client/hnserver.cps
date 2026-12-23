
% "@(#)hnserver.cps 3.1 3/19/90 Arthur van Hoff (Turing Institute)";


cdef set_system_day(string x)
	&SysDate 0 x put
cdef set_system_date(int x)
	&SysDate 1 x put
cdef set_system_month(string x)
	&SysDate 2 x put
cdef set_system_year(int x)
	&SysDate 3 x put
cdef set_system_hour(int x)
	&SysDate 4 x put
cdef set_system_min(int x)
	&SysDate 5 x put
