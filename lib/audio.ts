export type AudioOptions = { start: number; length: number; enhance: boolean; fade: boolean };

/** Cuts the chosen clip and processes it offline: optional clean-up, fades, then peak normalise. */
export async function prepareAudio(file: File, options: AudioOptions): Promise<AudioBuffer> {
  const decoder = new AudioContext();
  let source: AudioBuffer;
  try {
    source = await decoder.decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new Error('This audio file could not be read. Try MP3, M4A or WAV.');
  } finally {
    void decoder.close();
  }

  const start = Math.min(Math.max(options.start || 0, 0), Math.max(source.duration - 1, 0));
  const length = Math.min(options.length > 0 ? options.length : source.duration, source.duration - start);
  const rate = 48000;
  const ctx = new OfflineAudioContext(2, Math.ceil(length * rate), rate);
  const player = new AudioBufferSourceNode(ctx, { buffer: source });
  let node: AudioNode = player;
  const chain = (next: AudioNode) => { node.connect(next); node = next; };

  if (options.enhance) {
    chain(new BiquadFilterNode(ctx, { type: 'highpass', frequency: 35 }));
    chain(new BiquadFilterNode(ctx, { type: 'lowshelf', frequency: 120, gain: 2.5 }));
    chain(new BiquadFilterNode(ctx, { type: 'peaking', frequency: 3000, Q: 0.8, gain: 2 }));
    chain(new BiquadFilterNode(ctx, { type: 'highshelf', frequency: 9000, gain: 2 }));
    chain(new DynamicsCompressorNode(ctx, { threshold: -20, knee: 12, ratio: 3, attack: 0.005, release: 0.2 }));
  }
  if (options.fade) {
    const gain = new GainNode(ctx, { gain: 0 });
    const edge = Math.min(0.6, length / 4);
    gain.gain.setValueAtTime(0, 0);
    gain.gain.linearRampToValueAtTime(1, edge);
    gain.gain.setValueAtTime(1, length - edge);
    gain.gain.linearRampToValueAtTime(0, length);
    chain(gain);
  }
  node.connect(ctx.destination);
  player.start(0, start, length);
  const out = await ctx.startRendering();

  let peak = 0;
  for (let c = 0; c < out.numberOfChannels; c++) {
    for (const sample of out.getChannelData(c)) peak = Math.max(peak, Math.abs(sample));
  }
  const gain = Math.min(0.95 / (peak || 1), 4);
  for (let c = 0; c < out.numberOfChannels; c++) {
    const data = out.getChannelData(c);
    for (let i = 0; i < data.length; i++) data[i] *= gain;
  }
  return out;
}
