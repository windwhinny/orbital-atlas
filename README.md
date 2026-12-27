# Orbital Atlas

**English** · [简体中文](README.zh-CN.md)

Explore the Solar System in a browser or on a PICO 4. Watch the seasons change on Earth, follow a rocket into orbit, or zoom from Saturn’s rings down to a single piece of ice.

![Saturn casting a shadow across its rings, with the ring formation timeline open](docs/screenshots/saturn.jpg)

*Saturn and its rings. Select **Form rings** to follow an icy moon as it breaks apart in a 44-second simulation of one possible origin of the rings.*

## Run locally

Use Node.js 22.12+ and a browser with WebGL 2.

```sh
git clone https://github.com/windwhinny/orbital-atlas.git
cd orbital-atlas
npm ci
npm run build
```

Open `assets/index.html` in Chrome. Keep the generated `offline/` directory next to `assets/` so local files can load their textures. To take the app to a classroom, run `node build.mjs --standalone` and copy the resulting `offline/Orbital-Atlas.html` to the classroom computer.

The interface starts in English. Select **中文** in the upper right to switch to Chinese or **EN** to return. The browser remembers your choice when local storage is available.

## Four things to try

| Earth · June solstice | Moon · Waxing gibbous |
| --- | --- |
| [![Earth with the June temperature map and subsolar latitude](docs/screenshots/heat.jpg)](docs/screenshots/heat.jpg) | [![Lunar terrain with labeled maria and a phase slider](docs/screenshots/moon.jpg)](docs/screenshots/moon.jpg) |
| Turn on **Heat map**, then open **Orbit**. Compare the June and December solstices. Watch the gold line move between the tropics. | Drag the **Orbit** slider. Compare the lit terrain at first quarter and full Moon, then choose **View Earth** to reverse the perspective. |
| **Rocket · First stage** | **Mars · Surface** |
| [![First-stage engine firing above the coast with live simulated telemetry](docs/screenshots/rocket.jpg)](docs/screenshots/rocket.jpg) | [![Mars with Valles Marineris stretching across its surface](docs/screenshots/mars.jpg)](docs/screenshots/mars.jpg) |
| Select **Launch**, enable **Fuel tanks** and scrub through stage separation. Follow the payload until its solar panels open. | Find Valles Marineris, start the planet spinning and turn on **Spin axis**. Drag to inspect the opposite hemisphere. |

## Controls

Select the last name in the upper-left path to choose a target. The eight planets, Pluto, the Moon, Tiangong, a rocket and Saturn’s rings have close-up views. Select a satellite marker to follow it. Zooming out changes the framing while keeping the target selected.

| Device | Look around and zoom | Controls |
| --- | --- | --- |
| Desktop | Drag and scroll | Choose a view on the left, layers on the right and motion below. |
| Phone or tablet | Drag and pinch | Tap a bottom control to open it. Tap again or touch empty space to close it. |
| PICO 4 | Hold either trigger and drag, or use the left stick to orbit and the right to zoom | Open a secure WebXR page in the headset browser, select **Enter VR**, squeeze the grip to recenter and select **Exit VR** to leave. |

The camera, layers and motion controls work independently. Try pausing Earth’s spin while its orbit continues. To start at a specific target, append `?body=moon`, `?body=rocket`, `?body=saturn` or `?body=mars` to the page URL. Add `&axis=1` to show a planet’s reference lines.

## What the model represents

- Earth, the Moon and the Sun share a physical scale. The model uses a mean Earth–Moon distance of 384,400 km and an Earth–Sun distance of 1 AU. Close-up views frame each body separately. Markers stay legible even for very distant objects.
- The heat map interpolates 1991–2020 monthly averages of air temperature at 2 m from NOAA PSL’s NCEP/NCAR Reanalysis 1. **Light** shows solar elevation at local noon. These layers let you compare climate with illumination.
- Eclipse alignments, spacecraft trajectories and ring evolution are teaching models. Dates and orbital positions are approximate. The simulation cannot predict an eclipse or track a live mission.

## Development and credits

Run `npm run check` for the project contracts and `npm test` for the browser suite. Set `CHROME_BIN` to your Chrome executable if it is outside the default macOS location.

The [user guide](docs/GUIDE.zh-CN.md), [architecture](docs/ARCHITECTURE.md), [UI conventions](UI.md), [requirements](docs/REQUIREMENTS.md) and [development notes](DEVELOPMENT.md) are in Chinese.

The globe and sky textures include work by [Solar System Scope](https://www.solarsystemscope.com/textures/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Lunar maps come from NASA’s Scientific Visualization Studio. See [asset credits](assets/CREDITS.txt) for datasets, modifications and attribution, and the [Three.js license](assets/LICENSE) for the bundled renderer.
