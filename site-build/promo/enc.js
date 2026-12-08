// Frame-exact MP4 (H.264) encoding of a canvas in the browser with WebCodecs, muxed by Mediabunny.
import { Output, Mp4OutputFormat, BufferTarget, CanvasSource } from '/nm/mediabunny/dist/bundles/mediabunny.min.mjs';

export async function encoder(canvas, { fps = 30, bitrate = 8e6, keyFrameInterval = 2 } = {}) {
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: 'in-memory' }), target: new BufferTarget() });
  const src = new CanvasSource(canvas, { codec: 'avc', bitrate, keyFrameInterval, latencyMode: 'quality' });
  output.addVideoTrack(src, { frameRate: fps });
  await output.start();
  return {
    add: (i) => src.add(i / fps, 1 / fps),
    async finish(name) {
      await output.finalize();
      const buf = output.target.buffer;
      await fetch('/save/' + name, { method: 'POST', body: buf });
      return buf.byteLength;
    },
  };
}

export async function save(canvas, name, type = 'image/jpeg', q = 0.86) {
  const b = await new Promise((r) => canvas.toBlob(r, type, q));
  await fetch('/save/' + name, { method: 'POST', body: b });
}
