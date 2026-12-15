# Barakah Streets

A browser-based neighborhood driving and life-simulation game with optional multiplayer text and voice chat.

## Run locally

```sh
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Multiplayer connects automatically when the game starts.

The game can also be played from the repository's GitHub Pages site. GitHub Pages only hosts the single-player game; multiplayer chat and voice require running the Node server above on a WebSocket-capable host.

## Multiplayer and voice

Open the **Online** panel to see players and chat. Voice is opt-in: select **Join voice** and allow microphone access. The server relays WebRTC signaling; voice audio is peer-to-peer. Microphone access requires `localhost` or a secure HTTPS deployment. For peers behind restrictive networks, a TURN server may also be needed.

The server supports up to 16 simultaneous players. Set `PORT` to change the listening port.

## Controls

WASD / arrows to drive or walk, **E** to enter/interact, **Tab / P** for the phone, **Q** for quests, **T** for the map, and **Esc** to pause.
