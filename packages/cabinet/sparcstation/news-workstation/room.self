"Self 4.0 with several people in one world: what the Machine Room adds
 (VIRTUAL-NETWORK.md, 'Self with several people'). Read in at Self's prompt with
    '/usr/local/self-4.0/room.self' _RunScript

 The page connects to Self's own socket server, port 1275, a prompt for each connection, and sends
    desktop w alsoOpenOnDisplay: 'player1:0'     when player 1 comes into the room
    desktop w dropDisplay: 'player1:0'           when they leave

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

(message copy receiver: socketServer Selector: 'startSilently') fork resume
