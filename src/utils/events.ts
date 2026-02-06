import { EventEmitter } from 'node:events'

/**
 * Generic typed EventEmitter wrapper providing type-safe event handling
 */
export class TypedEventEmitter<TEvents extends { [K in keyof TEvents]: TEvents[K] }> {
  private emitter = new EventEmitter()

  on<K extends keyof TEvents & string>(event: K, listener: (data: TEvents[K]) => void): this {
    this.emitter.on(event, listener)
    return this
  }

  off<K extends keyof TEvents & string>(event: K, listener: (data: TEvents[K]) => void): this {
    this.emitter.off(event, listener)
    return this
  }

  emit<K extends keyof TEvents & string>(event: K, data: TEvents[K]): boolean {
    return this.emitter.emit(event, data)
  }

  once<K extends keyof TEvents & string>(event: K, listener: (data: TEvents[K]) => void): this {
    this.emitter.once(event, listener)
    return this
  }

  removeAllListeners(): this {
    this.emitter.removeAllListeners()
    return this
  }
}
