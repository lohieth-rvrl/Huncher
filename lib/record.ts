import { drawFrame, type Scene } from './draw';

/** A timer in a worker is throttled far less than one in a background tab. */
function ticker(ms: number, fn: () => void) {
  const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' }));
  const worker = new Worker(url);
  worker.onmessage = fn;
  return () => { worker.terminate(); URL.revokeObjectURL(url); };
}

/** Records the canvas and audio in real time. Rejects if aborted. */
export async function recordVideo(
  canvas: HTMLCanvasElement,
  audio: AudioBuffer,
  scene: Scene,
  onProgress: (seconds: number) => void,
  signal: AbortSignal,
): Promise<{ blob: Blob; extension: 'mp4' | 'webm' }> {
  const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm']
    .find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) throw new Error('This browser cannot record video. Use Chrome on a computer.');

  const g = canvas.getContext('2d')!;
  const ac = new AudioContext();
  const source = new AudioBufferSourceNode(ac, { buffer: audio });
  const analyser = new AnalyserNode(ac, { fftSize: 512 });
  const destination = ac.createMediaStreamDestination();
  source.connect(analyser);
  analyser.connect(destination);
  analyser.connect(ac.destination);
  const levels = new Uint8Array(analyser.frequencyBinCount);

  const stream = canvas.captureStream(30);
  stream.addTrack(destination.stream.getAudioTracks()[0]);
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8e6, audioBitsPerSecond: 192_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const stopped = new Promise<void>((resolve) => { recorder.onstop = () => resolve(); });

  await ac.resume();
  if (signal.aborted) {
    void ac.close();
    throw new Error('Recording cancelled.');
  }
  const t0 = ac.currentTime;
  const draw = () => {
    const t = Math.max(0, ac.currentTime - t0);
    analyser.getByteFrequencyData(levels);
    drawFrame(g, scene, levels, t);
    onProgress(Math.min(t, audio.duration));
  };
  draw();
  recorder.start(1000);
  source.start();
  const stopTicker = ticker(1000 / 30, draw);
  const finish = () => { if (recorder.state !== 'inactive') recorder.stop(); };
  const abort = () => { source.stop(); finish(); };
  source.onended = finish;
  signal.addEventListener('abort', abort, { once: true });
  try {
    await stopped;
  } finally {
    stopTicker();
    stream.getTracks().forEach((track) => track.stop());
    void ac.close();
  }
  if (signal.aborted) throw new Error('Recording cancelled.');
  const extension = type.includes('mp4') ? 'mp4' : 'webm';
  return { blob: new Blob(chunks, { type: type.split(';')[0] }), extension };
}
