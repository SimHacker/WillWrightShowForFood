# tumtum

Don's NeWS workstation: a SPARCstation 2 with 64 MB, SunOS 4.1.4 and OpenWindows 3,
named after Don's Sun 4/110. This page is served by Apache 1.3.42, built on this machine
with gcc 2.7.2.3.

Every machine in a room is tumtum to itself. To the others it is `player0`, `player1` or
`m1.player2`, whatever the room calls it; `cat /etc/sendmail.names` says which.

## Connect

Click one and Netscape opens a terminal with telnet in it.

- [TinyMUD](telnet://tumtum:4201): TinyMUD 1.5.5, on port 4201. Type `connect guest guest`,
  or `create` a name and password of your own.
- [LambdaMOO](telnet://tumtum:7777): LambdaMOO 1.8.1 with LambdaCore, on port 7777. Type
  `connect wizard` to log in.
- [tumtum](telnet://tumtum/): this machine itself, to log in as another user, or as yourself
  again.

More about them is on [the Programs page](programs.md#muds).

## The machine

- [Programs](programs.md): what runs here, from the root menu and from a shell.
- [Where things are](places.md): the directories, and the two disks.
- [The network](network.md): names, mail, remote shells, X displays, the web,
  SimCity with other players, and Titan.

## Elsewhere on this server

- [Don's home page](/~don/), in `/home/don/public_html`.
- [The Apache 1.3 manual](/manual/).

## Elsewhere on the network

- [Titan](http://titan/), the cabinet's own web server, at the router's address.

A page of your own goes in `public_html` in your home directory, and is `/~you/` here.

These pages are made from markdown in the repository the machine is built from,
`packages/cabinet/sparcstation/news-workstation/www`, by `build.sh www`.
