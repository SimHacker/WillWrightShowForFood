
/*
 * Sample program to illustrate the proposed NeWS Wire Service.
 * A slider is placed on the framebuffer, and values are notified
 * back to the client. If the slider is dragged to 0, the program
 * terminates.
 */

#include <wire/wire.h>
#include "wire_demo_cps.h"

/*
 * Slider callback function.
 */
void
my_slider_handler(tag, data)
int	tag;
caddr_t	data;
{
    /* 
     * Let's assume that the client wants to know the new value of the
     * slider when it changes. He must read it himself in this procedure.
     * The data argument in this case holds the server handle provided to
     * wire_RegisterTag().
     */
    float 	value;
    
    /* Suck the value off the wire */
    value = wire_ReadFloat();
    
    printf("The value of the slider is now %f\n", value);
    
    if  (value == 10.0)  {
	/*
	 * Modify the slider if its value is now 10.0!
	 */
	ps_grow_slider(10);
    }
}   /* my_slider_handler() */


/*
 * Quit callback function.
 * Triggered from the Quit window menu item.
 */
void
my_quit_handler(tag, data)
int	tag;
caddr_t	data;
{
    /*
     * Assume that there is no application specific cleanup required.
     */
    wire_ExitNotifier();
}   /* my_slider_handler() */


/*
 * Wire demo main program.
 */
main()
{
    wire_Wire	w;		/* My connection */
    int		slider_tag;	/* Client-side handle */
    int		quit_tag;
    
    /* Open a connection to your default NeWS server */
    w = wire_Open(NULL);
    
    /* download PDB generated CPS code */
    CPS_download_wire_demo_cps();

    /*
     * Reserve a set of tags (2 in this case) by which
     * server-based objects can call functions on the client-side.
     * Then register my functions to be called when this tag is received.
     * The registration function also takes an arbitrary client data
     * value, which in this case we choose to use to store the server
     * handle.
     */
    slider_tag = wire_AllocateTags(1);
    wire_RegisterTag(slider_tag, my_slider_handler, 0);
    
    quit_tag = wire_AllocateTags(1);
    wire_RegisterTag(quit_tag, my_quit_handler, 0);
    
    
    /* 
     * Send PS to the server to create a slider on the framebuffer.	
     * THIS IS NOT A FUNCTION PROVIDED BY THE WIRE SERVICE.
     * (Implementation below).
     */
    ps_create_slider(slider_tag, quit_tag, 100, 100, 200);
    
    /* 
     * Enter the read/dispatch loop. This function will not return
     * until after wire_ExitNotifier() has been called from inside
     * some callback function -- in this case my_quit_handler()
     */
    wire_EnterNotifier();
    
    /* Close and exit gracefully */
    wire_Close(w);
    exit(0);
}
