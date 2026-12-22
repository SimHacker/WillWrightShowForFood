/**
 * Alex Warth's A Guided Tour of Sketchpad, in order, for VideoSeries.svelte. `about` says in a line
 * what each part shows; his own notes are under each video on YouTube. New parts go at the end.
 * @type {import('../VideoSeries.svelte').Series}
 */
export const TOUR = {
	title: 'A Guided Tour of Sketchpad',
	by: 'Alex Warth',
	playlist: 'PLMogI9O83LiI',
	videos: [
		{ id: 'ox_M5YBl-XQ', title: "Demystifying Sutherland's Demos", length: '0:45', about: 'Why he rebuilt Sketchpad, and what the series is for.' },
		{ id: 'A9VoDavDY88', title: 'Lines, Arcs, and Constraints', length: '2:23', about: 'Drawing adds constraints by itself: a point dropped on a line stays on the line.' },
		{ id: '4K3s-fhvfEg', title: 'Drawing the Flange', length: '1:52', about: 'A rough sketch squared up with level and upright constraints, and guide lines for the hole.' },
		{ id: 'pZExNwxlNqk', title: 'Drawing the Rivet', length: '1:48', about: 'The famous rivet, pulled out of shape and solved back into it.' },
		{ id: 'RZbovHCTwMc', title: 'Masters and Instances', length: '2:23', about: 'An instance is a live view of its master: change the master and every instance changes.' },
		{ id: 'lwxIEVIKAQM', title: 'Attachers', length: '2:34', about: 'Points of a master that its instances can be joined by, here the rivet to the flange.' },
		{ id: 'GffVq_Dv_FY', title: 'The Hexagonal Pattern', length: '3:02', about: "One hexagon becomes a field of them, following the figures in Sutherland's thesis." },
		{ id: 'eI0UMa5mcJY', title: 'The Fish Scale Pattern', length: '0:56', about: 'The same lattice with its one building block changed from a half hexagon to an arc.' },
		{ id: 'o-pAtDRsW6U', title: 'A Building Block for the Truss Bridge', length: '1:34', about: 'Five lines, made into beams by fixing their lengths.' },
		{ id: 'y6rDs-1qXUk', title: 'Truss, Arch, and Cantilever Bridges', length: '4:05', about: 'Six blocks dismembered into beams and loaded; the solver works out the force in each.' },
		{ id: 'KDmGsFM1jNc', title: 'Text', length: '2:37', about: 'Letters are instances too, joined by attachers, and they follow a line or an arc.' }
	]
};
