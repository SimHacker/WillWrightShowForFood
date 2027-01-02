# Invitation à Patricia Benedetto, en français

La lettre de Don à Patricia, en français, pour l'envoyer par courriel. L'anglais est dans
[invitation.md](invitation.md), et les deux côte à côte dans [invitation-en-fr.md](invitation-en-fr.md).

---

Chère Patricia,

Je suis Don Hopkins, le visiteur qui vous a laissé un long message sur #labynet le jour de l'An. Le voici à nouveau, comme il faut, avec plus de place.

J'ai trouvé HC en cherchant un HyperCard qui tourne dans un navigateur, puis j'y ai trouvé MAC•CAM Workshop, avec son Forth qui compile les règles en tables. Je crois que nous avons été séparés à la naissance.

## Nos deux CAM

Je joue avec la même machine depuis des décennies. Au début des années 1990, j'ai écrit un simulateur de CAM-6 pour HyperLook, le système à la HyperCard que j'avais construit sur NeWS, le système de fenêtres PostScript de Sun. Le C écrivait les cellules en mémoire partagée, et PostScript les dessinait, dans des vues qui zoomaient et même dans une fenêtre en forme de lampe à lave.

Votre deuxième message sur Reddit, sur la renaissance de votre pile des années 1990 sur un Mac de 2026, c'est exactement ce que je fais avec mes vieux logiciels : recréer les environnements où ils tournaient, pour qu'ils tournent à nouveau. Et votre CAM pour X11, c'est de la vraie vieille école. Burger Becky, Rebecca Heineman, l'aurait adorée.

J'ai porté la mienne de plateforme en plateforme depuis. Elle est maintenant en JavaScript, [CAM6](https://github.com/SimHacker/CAM6), qui [tourne sur mon site](https://donhopkins.com/home/CAM6/) et programme ses règles en Forth, tout droit sorties du livre.

J'ai enregistré une [démo pour Norman Margolus](https://www.youtube.com/watch?v=LyLMHxRNuck) pour lui dire combien le livre m'a inspiré. J'ai aussi gardé des copies du Forth original de Tom Toffoli qui pilotait la vraie CAM-6 : [les écrans de la CAM](https://donhopkins.com/home/code/tomt-cam-forth-scr.txt) et [les écrans des utilisateurs](https://donhopkins.com/home/code/tomt-users-forth-scr.txt). Vous aimerez peut-être les comparer avec vos propres Forth.

La CAM-6 a fait de [Rudy Rucker](../rudy-rucker/) un programmeur Forth, lui aussi. Quand la carte de l'université de San José est arrivée en 1987 sans logiciel, Toffoli lui a envoyé le Forth, et Rudy a écrit : « s'il fallait connaître Forth pour voir des automates cellulaires, alors, bon sang, je connaîtrais Forth. » Il l'a appris vite, a bidouillé la CAM-6 pendant des mois, et en a fait la démonstration toute la nuit à la conférence Hackers en octobre. C'est à Hackers que nous nous sommes rencontrés ([son récit, dans le manuel de CelLab](https://www.fourmilab.ch/cellab/manual/chap5.html#t2)).

Nous ne nous connaissions pas, et pourtant le même livre nous a envoyés sur la même route, chacun avec un Forth, chacun dans un système à la HyperCard, à peu près au même moment. J'adore ce genre d'évolution parallèle, et je sais que Tom et Norm seront ravis de l'apprendre.

## HC dans la Machine Room

Je m'occupe de la [HyperTIES Machine Room](https://hyperties.org/machine/), un musée de logiciels vivants où beaucoup d'émulateurs et d'applications web, en modules WASM et en JavaScript, tournent côte à côte avec leur histoire.

HC-Web est déjà son lecteur HyperCard, construit depuis votre dépôt à un commit précis, crédité à vous et à Claude, avec votre licence MIT à côté. Il joue votre pile Home, Tetris, Arkaprout et les autres. Un Mac émulé avec le HyperCard d'Apple pourra plus tard tourner à côté, comme référence.

J'aimerais que MAC•CAM en soit la pièce maîtresse. J'adorerais que nous échangions des règles, les vôtres dans ma CAM6 et les miennes dans MAC•CAM, et que nous nous montrions les astuces que chacune de nos machines a et pas l'autre : deux cuisiniers du même livre de recettes qui préparent un festin ensemble. Et j'ai vu pluie.stack, la vidéo dans une carte à travers un masque : superbe.

## Le livre, rendu jouable

Norman Margolus m'a donné la permission de prendre des chapitres de *Cellular Automata Machines* et d'en faire des versions web ludiques et éducatives, avec même son propre texte pour les expliquer. Je ne vois pas de meilleure partenaire que vous pour cela. Aimeriez-vous y travailler avec moi, chapitre par chapitre, avec les règles qui tournent en direct à côté du texte, en anglais et en français ?

## Un pont entre WASM et JavaScript

Ce que je veux le plus, c'est que HC joue avec tout le reste de la salle : qu'il pilote, et soit piloté par, les autres émulateurs, les applications web, et les langages de programmation visuels comme Snap!.

J'en ai fait beaucoup. [Bridge](https://github.com/SimHacker/bridge) permet de piloter et de développer des applications Unity3D en JavaScript, pour qu'on puisse les étendre et les programmer en direct pendant qu'elles tournent. Son moteur le plus important est la version WebGL de Unity, en WebAssembly. [Micropolis](https://micropolisweb.com/), le SimCity libre, est un moteur en C++ compilé en WASM et piloté depuis JavaScript.

La leçon des deux : la plupart des services web ont des bibliothèques JavaScript complètes et bien entretenues, et peu ont autre chose. Alors il ne faut pas les réécrire dans le module WASM. Il vaut mieux utiliser les meilleures bibliothèques JS dans le navigateur, et laisser le module les appeler à travers un pont.

Je veux repenser ce pont de zéro, indépendamment de Unity, comme un petit « service de dépêches » semblable à celui qu'avait TNT, la boîte à outils de NeWS : des messages JSON sur des canaux nommés, que chaque côté peut envoyer et écouter. Je m'en servirai d'abord pour Micropolis, où je tiens les deux côtés.

C'est ainsi que mes piles HyperLook dans le serveur NeWS parlaient aux programmes écrits en C : SimCity, mon automate cellulaire, une table de mixage et une application de capture vidéo, avec des messages dans les deux sens et de la mémoire partagée pour que les deux côtés puissent dessiner sur les mêmes bitmaps. Quand on collait un dessin HyperLook dans les cellules de la CAM, PostScript le dessinait dans la mémoire même où le code C faisait tourner l'automate.

Pour HC, cela voudrait dire :

- des XCMD et des XFCN écrits en JavaScript, à côté de ceux en WASM ;
- des bibliothèques JavaScript et des services web emballés en XCMD que toute pile peut utiliser ;
- la page qui envoie des messages dans une pile, et une pile qui demande à la page une carte, un son ou une caméra ;
- deux piles dans deux fenêtres, ou une pile et ma CAM6, qui se parlent.

Rien d'autre n'approche ce que vous avez fait, et c'est quelque chose dont j'ai vraiment besoin. J'aimerais collaborer avec vous, l'améliorer et construire dessus. Si l'idée vous plaît, je serais heureux d'écrire le pont avec vous et de vous envoyer des pull requests, pour que HC reste le vôtre et que tout s'accorde avec la façon dont HC fonctionne.

## La musique

Et Le Musicologue ! Nous avons beaucoup à nous dire. Utilisiez-vous Max, ou Max/MSP ? Vous souvenez-vous d'antiorp, de Netochka Nezvanova et de NATO.0+55 ? Étiez-vous sur nettime, ou du côté de l'IRCAM ou de STEIM ? J'aimerais vous présenter mes amis David Levitt, qui a fait du jazz computationnel avec Marvin Minsky au MIT, et Paul Lamere, qui a créé l'Infinite Jukebox.

J'ai aussi fait un « gaz musical », un automate de gaz sur réseau dont les collisions jouent des grains de son. Le rendre agréable à l'oreille est un problème difficile et passionnant, même si mon gaz à pets et mon gaz hilarant étaient amusants, et qu'on pouvait les mélanger dans n'importe quelle proportion et à n'importe quelle pression. Votre gaz FHP pourrait chanter, lui aussi.

## Une conversation

Je fais aussi des Repo Shows : de longues conversations enregistrées avec des gens à propos de leur code, avec le code à l'écran. J'adorerais en faire une avec vous sur HC, MAC•CAM, Le Musicologue, vos Forth et vos fourmis. Elle pourrait être en français, avec des sous-titres.

Merci pour HC, et d'avoir ramené MAC•CAM à la vie. Lire votre carnet a illuminé mon année, et nous n'en sommes qu'au premier jour.

Don Hopkins
