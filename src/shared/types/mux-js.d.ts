declare module 'mux.js' {
  type Segment = { initSegment: Uint8Array<ArrayBuffer>, data: Uint8Array<ArrayBuffer> }

  class Transmuxer {
    constructor(options?: { remux?: boolean })
    on(event: 'data', listener: (segment: Segment) => void): void
    push(bytes: Uint8Array): void
    flush(): void
  }

  const muxjs: { mp4: { Transmuxer: typeof Transmuxer } }
  export default muxjs
}
