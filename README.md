# DEPOT MANAGER

A mobile-first, Ukrainian-language browser game in which you manage a fictional municipal trolleybus depot. The city, finances, companies, statistics and operating model are fictional gameplay estimates, not data on a real operator.

## Launch

- Open the repository's GitHub Pages URL in your browser.
- On iPhone: open it in Safari → Share → Add to Home Screen, if you want an app-like shortcut.
- On desktop or Android: use the browser's Install option if available.
- To run locally, start `python3 -m http.server 8080` in this folder and visit `http://localhost:8080/`.

Internet is needed for the first visit. The service worker caches the game shell and local resources for subsequent offline play, subject to the browser's storage limits. Progress is saved in this browser.

## How to play

You begin with 47 trolleybuses, of which 23 are roadworthy (18 operating and 5 available), 126 staff and ₴8.4 million in operating funds. Four routes are initially open; two additional routes can be unlocked through contact-network development and municipal contracts. Use the overview to see operational and financial conditions, manage the vehicles and route deployments, recover broken vehicles, and gradually improve depot reliability.

- **Depot and fleet:** inspect vehicles, dispatch and recall, repair and overhaul using limited workshop bays, change livery, and acquire vehicles from 11 fictional gameplay catalog models.
- **Routes:** set service targets, configure route timetable/headway, assign suitable vehicles and check coverage; use auto dispatch if helpful.
- **Staff:** hire staff to meet operating demand.
- **Finance and upgrades:** balance operating income, maintenance, payroll and investment costs; use procurement, one-time donation programs and tenders to expand the fleet. Adjust the fare and seek limited emergency municipal support when needed.
- **Time:** advance the simulation and observe changing daily operations, maintenance and weather.
- **Drive:** optionally take the wheel of a virtual transit vehicle and attempt a compressed 570–865 metre service run. Hold acceleration/brake and steering with the touch controls or WASD/arrow keys, stop within 13 metres of a stop, open doors and wait for boarding, then close doors before moving. Respect simulated speed limits, traffic signals and road obstacles; completed trips affect the depot, while abandoned trips do not. This is an interactive browser mini-game, not real driving instruction or a simulator connected to any actual vehicle or hardware.

The aim is to keep transport running regularly, improve the available fleet and maintain a sustainable budget. All actions are local game state changes; the game has no account, server, live transport integration or multiplayer.

## Deploy

Upload the release files to a dedicated GitHub repository. Under **Settings → Pages**, choose **Deploy from a branch**, branch `main`, directory `/ (root)`. All app resources use relative paths for GitHub Pages project URLs. For future updates, increment the cache version in `sw.js`.

No private data, credentials, or external APIs are needed.
