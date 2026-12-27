import {sceneDefinitions} from 'atlas:scenes'
import {zoomTree} from '../camera/ranges.js'
import {createSceneRegistry} from '../lessons/registry.mjs'
import {state} from './state.js'

const registry=createSceneRegistry(sceneDefinitions,zoomTree,state)

export {registry}
