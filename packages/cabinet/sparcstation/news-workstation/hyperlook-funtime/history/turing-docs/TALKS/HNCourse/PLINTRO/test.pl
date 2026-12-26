
go :-
      hn_start,
      hn_show(stack('ExampleObjects')),
      hn_run.

hn_message(stack(Stack),Message,Args) :-
      write('Stack: '),
      write(Stack),nl,
      write('Message: '),
      write(Message),nl,
      write('Args: '),
      write(Args),nl,nl.

hn_message(Stack:Object,Message,Args) :-
      write('Stack: '),
      write(Stack),
      write(' Object: '),
      write(Object),nl,
      write('Message: '),
      write(Message),nl,
      write('Args: '),
      write(Args),nl,nl.

% catch anything else
hn_message(_,_,_).

change :-
	hn_set_text('ExampleObjects':edittext(textbox), 
		text([one, two,three])),
	hn_send('ExampleObjects':slider(slider), 'SetValue', [10]),
	hn_send('ExampleObjects':pulldown(menu), 'SetValue', 
		[[string('one'), string('two'), string(-), string('three')]]),
	hn_send('ExampleObjects':colorselect(color), 'SetValue', [[0,0,0,0]]).

