"Self 4.0 with several people in one world: what the Machine Room adds
 (VIRTUAL-NETWORK.md, 'Self with several people'). Read in at Self's prompt with
    '/usr/local/self-4.0/room.self' _RunScript

 Once a second Self looks for the file /tmp/self-room/in, runs what is in it, and removes it, which
 is the answer. The page writes it over rsh:
    desktop w alsoOpenOnDisplay: 'player1:0'     when player 1 comes into the room
    desktop w dropDisplay: 'player1:0'           when they leave
 A file and a timer, not Self's socket server on port 1275: that waits for SIGIO, and in a resumed
 snapshot it sometimes never hears a connection, while the world and its timers run on.

 When a display goes away Self aborts the process that was drawing on it, which is the one that
 runs the whole world. dropDisplay: stops what is left, forgets that display's window, buffer, hand
 and edges without a word to its X server, and starts the world again."

traits worldMorph _AddSlots: ( |
    dropDisplay: d = ( | lost |
        lost: list copyRemoveAll.
        winCanvases with: hands Do: [| :wc. :h |
            (wc xDisplay name matchesPattern: d, '*') ifTrue: [ lost add: h ].
        ].
        lost isEmpty ifTrue: [ ^ self ].
        stop.
        lost do: [| :h. wc. bc |
            wc: winCanvasForHand: h.
            bc: bufCanvasForHand: h.
            morphs copy do: [| :m |
                (m morphTypeName = screenEdge morphTypeName) ifTrue: [
                    (m winCanvas = wc) ifTrue: [ m delete ].
                ].
            ].
            hands:       (hands       asList remove:  h) asVector.
            winCanvases: (winCanvases asList remove: wc) asVector.
            bufCanvases: (bufCanvases asList remove: bc) asVector.
        ].
        winCanvases isEmpty ifFalse: [ go ].
        self).
| )

globals _AddSlots: ( | roomMail = ( |
    parent* = traits oddball.
    file = '/tmp/self-room/in'.
    listen = (
        [
            times delay: 1000.
            (unixFile exists: file) ifTrue: [
                file _RunScriptIfFail: [].
                unix unlink: file IfFail: [].
            ].
        ] loop).
| ) | )

(message copy receiver: roomMail Selector: 'listen') fork resume
