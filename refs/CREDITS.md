# Reference stills: credits

These 22 screenshots are the quality bar the critic compared every round against. They are
public store screenshots, fetched with `node tools/fetch-refs.mjs` from each game's Steam
store page. They are **study references only**: nothing from them is used, traced, sampled or
shipped in the game, and the image files themselves are gitignored and are never committed.
All rights belong to the developers and publishers listed.

| File | Game | Developer | Publisher | Source | What it was studied for |
| --- | --- | --- | --- | --- | --- |
| `celeste-00.jpg` | Celeste | Maddy Makes Games, Extremely OK Games | Maddy Makes Games | https://store.steampowered.com/app/504230/ | snowy cabin at night, warm windows against cold blues, snow on every ledge |
| `celeste-01.jpg` | Celeste | Maddy Makes Games, Extremely OK Games | Maddy Makes Games | https://store.steampowered.com/app/504230/ | dusk sky: big soft cloud shapes, restrained pink and violet palette |
| `fox-n-forests-00.jpg` | FOX n FORESTS | Bonus Level Entertainment, astragon Development | astragon Entertainment | https://store.steampowered.com/app/603400/ | a small fox hero that stays readable, winter mountains in parallax |
| `fox-n-forests-06.jpg` | FOX n FORESTS | Bonus Level Entertainment, astragon Development | astragon Entertainment | https://store.steampowered.com/app/603400/ | snow and ice tiles, layered frozen background |
| `fox-n-forests-08.jpg` | FOX n FORESTS | Bonus Level Entertainment, astragon Development | astragon Entertainment | https://store.steampowered.com/app/603400/ | snowy night, lit windows, moon |
| `inmost-07.jpg` | INMOST | Hidden Layer Games | Chucklefish | https://store.steampowered.com/app/938560/ | fog and distance haze, tiny character in a big quiet space |
| `inmost-09.jpg` | INMOST | Hidden Layer Games | Chucklefish | https://store.steampowered.com/app/938560/ | light shafts, dark foreground silhouettes framing the scene |
| `kingdom-new-lands-01.jpg` | Kingdom: New Lands | Noio | Raw Fury | https://store.steampowered.com/app/496300/ | side-on winter village, falling snow, depth layers |
| `kingdom-two-crowns-00.jpg` | Kingdom Two Crowns | Fury Studios, Coatsink | Raw Fury | https://store.steampowered.com/app/701160/ | dusk horizon, moon, strong parallax and atmosphere |
| `kitsune-tails-03.jpg` | Kitsune Tails | Kitsune Games | Kitsune Games, MidBoss | https://store.steampowered.com/app/1325260/ | cute fox platformer: clean readable sprites and a tidy HUD |
| `owlboy-00.jpg` | Owlboy | D-Pad Studio | D-Pad Studio | https://store.steampowered.com/app/115800/ | hi-bit detail density, painterly clouds, small hero against a big sky |
| `owlboy-08.jpg` | Owlboy | D-Pad Studio | D-Pad Studio | https://store.steampowered.com/app/115800/ | snow treatment, character animation poses |
| `potion-permit-07.jpg` | Potion Permit | MassHive Media | PQube | https://store.steampowered.com/app/1337760/ | town at night: lamp glows and window light tinting what is near |
| `rain-world-07.jpg` | Rain World | Videocult | Akupara Games | https://store.steampowered.com/app/312520/ | small pale animals reading against layered pink haze |
| `replaced-05.jpg` | REPLACED | Sad Cat Studios | Thunderful Publishing | https://store.steampowered.com/app/1663850/ | golden light, haze and dark foreground silhouettes passing the camera |
| `replaced-10.jpg` | REPLACED | Sad Cat Studios | Thunderful Publishing | https://store.steampowered.com/app/1663850/ | dusk depth layers, rim light |
| `a-space-for-the-unbound-06.jpg` | A Space for the Unbound | Mojiken | Toge Productions, Cube Game | https://store.steampowered.com/app/1201270/ | a lived-in street: rich small details on every house |
| `a-space-for-the-unbound-10.jpg` | A Space for the Unbound | Mojiken | Toge Productions, Cube Game | https://store.steampowered.com/app/1201270/ | row of houses side-on, wires, signs, roof detail |
| `sea-of-stars-sunset-edition-12.jpg` | Sea of Stars | Sabotage Studio | Sabotage Studio | https://store.steampowered.com/app/1244090/ | moon, mountains and a limited, cohesive palette |
| `shovel-knight-treasure-trove-12.jpg` | Shovel Knight: Treasure Trove | Yacht Club Games | Yacht Club Games | https://store.steampowered.com/app/250760/ | sunset sky bands, pine silhouettes in parallax, bold readable hero |
| `stardew-valley-08.jpg` | Stardew Valley | ConcernedApe | ConcernedApe | https://store.steampowered.com/app/413150/ | festival at night: strings of coloured lights, cosy warmth |
| `tails-noir-01.jpg` | Tails Noir | Eggnut | Raw Fury | https://store.steampowered.com/app/865610/ | evening street, string lights, soft glows, depth |

To fetch them again (they are not in the repository):

```
REF_PICKS='{"504230":[0,1],"603400":[0,6,8],"938560":[7,9],"496300":[1],"701160":[0],"115800":[0,8],"1337760":[7],"312520":[7],"1663850":[5,10],"1201270":[6,10],"413150":[8],"250760":[12],"865610":[1],"1325260":[3],"1244090":[12]}' node tools/fetch-refs.mjs pick refs
```
