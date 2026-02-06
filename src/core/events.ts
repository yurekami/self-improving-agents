import type { SiaEvents } from '../types.js'
import { TypedEventEmitter } from '../utils/events.js'

export type SiaEventEmitter = TypedEventEmitter<SiaEvents>

export function createEventEmitter(): SiaEventEmitter {
  return new TypedEventEmitter<SiaEvents>()
}
