# Lakeday

A personal planner that runs entirely in the browser. Every finished habit puts a sail up on a lake, and the lake follows the real sun, moon and weather over Madison, Wisconsin.

## How it works

- **No server and no account.** It is plain HTML, CSS and JavaScript. Your entries stay in your browser.
- **Live weather.** Each time the page opens, and every ten minutes after that, it asks [Open-Meteo](https://open-meteo.com/) for Madison's conditions. If that fails it asks the National Weather Service. The last forecast is kept, so the lake still works offline.
- **One simulation per condition.** Every weather code a forecast can report has its own scene, shaped by temperature, wind, cloud, snow on the ground and the last week of cold. See `CODE` in `sky.js`.
- **Real sky.** Sun and moon positions, moon phase, sunrise and sunset are worked out from the clock.
- **Works offline** and installs like an app.
- **Optional sync.** Setup can keep devices in step through a secret gist in your own GitHub account, encrypted on the device first.

## Files

| File | What it does |
| --- | --- |
| `core.js` | Storage, habits, grades, calendar and quick add |
| `sky.js` | Sun, moon, weather and conditions |
| `lake.js` | The lake simulation |
| `sync.js` | Optional encrypted sync |
| `tools.js` | Voice, calendar files, syllabus reader |
| `ui.js`, `views.js`, `more.js`, `app.js` | Screens, dialogs and actions |

To run it on your computer, serve the folder with any web server, such as `python3 -m http.server`.

Weather data by Open-Meteo.com (CC BY 4.0). Font: Alegreya Sans, SIL Open Font License 1.1.
