INCDIRS = -I$(HNHOME)/include -I$(OPENWINHOME)/include
LDPARM  = -L$(HNHOME)/lib -lhn

all: client1 creeper

client1: client1.c
	cc -o client1 $(INCDIRS) client1.c $(LDPARM)

creeper: creeper.c
	cc -o creeper $(INCDIRS) creeper.c $(LDPARM)
