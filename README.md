# Tehran Shadows — Prototype 01

A browser-based, procedural third-person neighborhood prototype built with Three.js and Vite. The fictional Mehrabad district uses original procedural geometry and Persian shop/street signage; it contains no GTA assets.

## Run

```sh
npm install
npm run dev
```

Open the Vite URL shown in the terminal. Production build: `npm run build`.

## Controls

- **WASD** move; **Shift** sprint; **Space** jump
- **Mouse** orbit the third-person camera (click the game if pointer lock is released)
- **E** enter/exit the Peykan-inspired sedan when nearby
- **F** talk to the active story character; **F** or **Enter** advances Persian/English dialogue
- While driving: **W/S** accelerate, brake/reverse; **A/D** steer
- **Esc** pause/resume

The first original side-story, **A Note at Dusk**, takes you from Niloofar's bakery to Reza's garage. Quest state resets when you select Restart. The starting scene is near the central crossing.

## Living Tehran

Mehrabad now runs six route-following Iranian-style traffic cars (Pride, Peugeot 405, Samand, Peykan, Pars and Tiba), three parked cars, timed traffic signals at three junctions, and twelve sidewalk pedestrians with idle/wait behavior and obstacle avoidance. Four selected Persian storefronts offer a small purchasable stock; approach and press **E**, then use **1–3** or click an item and **E/Esc** to leave. A gradual three-minute day/night cycle warms shop windows and switches on street lighting after dusk. Bus shelter, public phone, benches and litter bins add neighborhood detail.
