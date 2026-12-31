# Street Impostor

Real-world social deduction game: GPS map, rooms, meetings, impostors, tasks, AI photo checking.

## Put it online (free)

1. **AI key:** open https://aistudio.google.com, sign in, choose "Get API key", copy it.
   Keep it private. Never paste it into a chat or into the code.
2. **GitHub:** create an account at https://github.com, make a new repository,
   then "uploading an existing file" and upload `server.js`, `index.html`, `scene.js`, `three.min.js`, `package.json`.
3. **Render:** sign in at https://render.com with GitHub, New > Web Service, pick the repository.
   - Language: Node
   - Build command: `npm install`
   - Start command: `node server.js`
   - Instance type: Free
   - Environment variable: `GEMINI_API_KEY` = your key
4. Open the `https://....onrender.com` link on every phone and allow location.

The free server sleeps after 15 minutes without visitors and takes about a minute to wake.
Rooms are kept in memory, so a restart ends the game.

Optional variable `GEMINI_MODEL` changes the AI model (default `gemini-3.5-flash-lite`).
Without a key the game works, but photos are accepted unchecked.

## Test alone at home

On a computer with Node 18+: `node server.js`, then open `http://localhost:3000?p=1`,
`?p=2`, `?p=3` in three tabs. Create a room in one, join from the others.
Turn on "Test mode" in settings to move by tapping the map.

## How to play

- Host creates a room, shares the 5-letter code, places tasks, presses Start.
- The host's position at Start is the meeting point.
- Crewmates walk to yellow dots and finish tasks. Impostors get close and press Kill.
- A victim stays silent; others report the body if they find it.
- Meeting: walk to the meeting point, talk, vote.
- Lights sabotage: crew radar goes off until someone fixes the switch.
- Reactor sabotage: two living players must stand at the two red points in time.

## Safety

Play in a park, campus or ground you are allowed to use. No roads, water, rooftops
or private property. Don't photograph people. Children should play with an adult around.

## Limits

- Phone GPS is often wrong by 5 to 20 m, more indoors. Use bigger distances if needed.
- The screen must stay on; a locked phone stops sending location.
- A determined cheater can fake GPS or photograph a picture. Play with friends.

## Android app

1. Put the server online first (steps above).
2. Copy `StreetImpostor.apk` to each Android phone (Android 8 or newer) and open it.
   Allow "install unknown apps" when asked.
3. Allow location and camera, type your server address once, and play.

The app is a full-screen shell with native location and camera permissions; the game
loads from your server, so it needs internet. Press Back to change the server address.

## Satellite view

1. Make a free account at https://cloud.maptiler.com and copy your API key.
2. On Render, add an environment variable `MAPTILER_KEY` with that key, then save and deploy.
3. The log should say `(Satellite on)`. Without a key the dark street map is used.

The key is visible to players' phones, so restrict it to your game's address in MapTiler.
MapTiler's free plan is for testing and non-commercial use and requires its logo on the map.

## Practice bots

In the lobby the host can tap "+ Add practice bot" (add two or more) to try the game alone.
Bots walk, do tasks, kill, report and vote. Turn on Test mode to move by tapping the map.
