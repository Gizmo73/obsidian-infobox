// The designs that come with the plugin, from the `designs` folder.

import creature from "../designs/Creature.md";
import deity from "../designs/Deity.md";
import district from "../designs/District.md";
import geography from "../designs/Geography.md";
import landmass from "../designs/Landmass.md";
import letter from "../designs/Letter.md";
import literature from "../designs/Literature.md";
import locale from "../designs/Locale.md";
import npc from "../designs/NPC.md";
import organisation from "../designs/Organisation.md";
import plane from "../designs/Plane.md";
import player from "../designs/Player.md";
import pointofInterest from "../designs/Point of Interest.md";
import region from "../designs/Region.md";
import settlement from "../designs/Settlement.md";
import vehicle from "../designs/Vehicle.md";
import world from "../designs/World.md";

/** By name, as the text of a design note. */
export const BUILT_IN: Record<string, string> = {
	Creature: creature,
	Deity: deity,
	District: district,
	Geography: geography,
	Landmass: landmass,
	Letter: letter,
	Literature: literature,
	Locale: locale,
	NPC: npc,
	Organisation: organisation,
	Plane: plane,
	Player: player,
	"Point of Interest": pointofInterest,
	Region: region,
	Settlement: settlement,
	Vehicle: vehicle,
	World: world,
};
