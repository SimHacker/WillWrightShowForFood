# The network

Inside, this machine is always tumtum, 192.168.60.2, and its router is 192.168.60.1.
Outside, the page it runs in gives it an address on a network of its own: your other
machines, in other tabs of this browser, are `m0`, `m1` and on; and in a room, other
players' machines are `player1`, `player2`, and their other machines `m1.player1` and so
on. `/etc/hosts` has every name a room can have.

## This machine's names

Every 15 seconds `netnames` asks the router for this machine's names, by TFTP, and keeps
them in `/etc/sendmail.names`: first the name the room knows it by, then its other ones.

    cat /etc/sendmail.names

## Mail

`sendmail` delivers to the machines of a room directly. Send mail to a user at a machine's
name:

    mail don@player1
    mail root@m1

Mail goes out from your user at this machine's room name, so a reply comes back here.
`mail` with no arguments reads yours; so does Mailtool.

## Remote shells and logins

Every machine trusts every other, as a 1993 lab did: `+` in `/etc/hosts.equiv` and in root's
and don's `.rhosts`.

    rsh player1 who
    rlogin m1
    ping player1

## X displays

OpenWindows lets any machine draw on its screen (`xhost +`). Run a program on this machine
with its windows on another's:

    xclock -display player1:0 &

## SimCity with other players

1. On the machine of the player who is joining, run `simcity-sound`, so they hear their
   own sounds.
2. On the machine running Multi Player SimCity, choose Add Player in the SimCity menu, and
   type their display: `player1:0`.

## The web

Apache serves this site on port 80 to every machine in the room: `http://player1/` from
here is the other player's home page, and `http://player1/~don/` their don's.

## Titan

The router, 192.168.60.1, is `titan` in `/etc/hosts`. It is the cabinet itself, the program
running this machine in the browser, and it answers on the network as a host of its own.

- [Titan's web](http://titan/): a dashboard of what Titan knows, with a page for each part: the
  network, its connections, its files, the browsers that have asked, this machine, and SunOS as
  `ps` and `netstat` would tell it, read from the kernel's memory from outside.
- SimCity calls Titan on port 7777, and the page runs the game through that connection.
- Titan logs in here as root by `rsh` to put files on this machine and run things for the
  page.

Files go to Titan and back by TFTP. Titan keeps them, and lists them on its web page:

    tftp titan
    tftp> binary
    tftp> put city.cty
    tftp> get city.cty
