import {startDesktop} from './input/desktop.js'
import {startControllers} from './input/xr.js'
import {startFrames} from './runtime/frame.js'

// Finish wiring the module graph before reading the URL, painting controls or ticking time.
startDesktop()
startControllers()
startFrames()
