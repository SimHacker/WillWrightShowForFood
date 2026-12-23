cdef hlps_start(string hlhome, string program, int pid,
    		int intro, int basetoken, int basetag)
 
	version cvi 2 eq {
		systemdict /shareddict growabledict ?put
	} {
		/NeWS 3 0 findpackage beginpackage
		/TNTCore 3 0 findpackage beginpackage
		/TNT 3 0 findpackage beginpackage
	} ifelse

	shareddict /HLStatus known not {(HLHOME) hlhome putenv} if

	(HLHOME) getenv (/src/HyperLook/init.ps) append run
	ClientUtil begin userdict begin

	% define tokens
	/Send cvx		0 basetoken add setfileinputtoken
	/ConnectShowStack cvx	1 basetoken add setfileinputtoken
	/HideStack cvx		2 basetoken add setfileinputtoken
	/FindStack cvx		3 basetoken add setfileinputtoken
	/FindObject cvx		4 basetoken add setfileinputtoken
	/PrintClient cvx	5 basetoken add setfileinputtoken
	/nullarray cvx		6 basetoken add setfileinputtoken
	
	% install error handler to bring up PostScriptError stack
	% context = [.... target args meth receiver sender previousctx]
	/nullctx
	    [null nullarray /executing-client-file null currentfile nullarray]
	def
	currentprocess /ErrorDetailLevel 2 put

	% setup correct context
	/Self currentfile def
	/MyStack null def
	program pid basetag ConnectClient

	{
		{currentfile cvx exec} stopped 
		currentfile status not {quit} if
		{
			currentprocess /$error get
			dup /message get 1 index /errorname get clienterror
			{currentprocess /$error get ErrorHandler} stopped pop
			clear
		} if
	} loop


cdef hlps_stop()
	DisconnectClient

cdef hlps_put()
	put

cdef hlps_get()
	get

cdef hlps_send()
	{send} stopped {clear null} if

cdef hlps_checknull()
	null eq

cdef hlps_null()
	null

cdef hlps_true()
	true

cdef hlps_false()
	false

cdef hlps_path(string s)
	s AddApplicationResourceDir

cdef hlps_name(string s)
	s cvn

cdef hlps_string(cstring s)
	s

cdef hlps_float(float f)
	f

cdef hlps_integer(int i)
	i

cdef hlps_begin_array()
	mark

cdef hlps_end_array()
	]

cdef hlps_ps(postscript ps)
	ps

cdef hlps_token(token t)
	t
