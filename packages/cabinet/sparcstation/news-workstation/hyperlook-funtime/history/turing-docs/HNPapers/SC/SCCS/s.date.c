h57899
s 00000/00000/00096
d D 1.4 91/06/12 19:39:55 tim 4 3
c Graphical version w/ multiple sheets and vars
e
s 00000/00000/00096
d D 1.3 91/06/03 12:12:01 tim 3 2
c Graphical working version w/ references
e
s 00000/00000/00096
d D 1.2 91/05/14 23:30:14 tim 2 1
c First graphics version
e
s 00096/00000/00000
d D 1.1 91/05/12 12:12:55 tim 1 0
c date and time created 91/05/12 12:12:55 by tim
e
u
U
f e 0
t
T
I 1
/* %Z%%M% %I% %G% Tim NIblett */

/* Date calculations */

#include <stdio.h>
#include <string.h>

char *days[] = {
	"Sunday",
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday"
};

char *months[] = {
	"zero",
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December"
};

long to_julian(long dd, long mm, long yyyy)
{
	long julian, calc2;
	int calc1, calc3, calc4 = 0;
	
	calc1 = mm * 30.6 + 2.6;
	calc2 = (yyyy-1900) * 365.25;
	calc3 = yyyy % 4;
	
	if (mm < 3) {
		calc4 = mm;
		if (calc3)
			calc4++;
	}
	return(dd + calc1 + calc2 + 2414985L + calc4);
}

void from_julian(long julian, long *dd, long *mm, long *yyyy)
{
	long a, b, c, calc1, calc2;
	
	a = julian - 2415020;
	calc1 = a/365.25;
	*yyyy = 1900 + calc1;
	calc2 = calc1 * 365.25;
	b = a - calc2;
	if (b < 60) {
		if (!((*yyyy)%4))
			b++;
		if (b < 32) {
			*mm = 1;
			*dd = b;
		}
		else {
			*mm = 2;
			*dd = b-31;
		}
	}
	else {
		*mm = (b+32.25)/30.6;
		c = *mm * 30.6 - 32.4;
		*dd = b - c;
	}
	return;
}

int wkday(int dd, int mm, int yyyy)
{
	return (to_julian(dd, mm, yyyy)+1) % 7;
}


char *date_string(long julian)
{
	static char buf[100];
	int lim = 0;
	long dd, mm, yyyy;
	
	from_julian(julian, &dd, &mm, &yyyy);
	
	sprintf(buf, "%s %ld %s %ld", days[wkday(dd,mm,yyyy)], dd, months[mm], yyyy);
	return(buf);	
}
E 1
