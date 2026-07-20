// workers/waveformWorker.ts

interface WorkerInput {
  id: string;
  arrayBuffer: ArrayBuffer;
  peakCount?: number;
}

interface WorkerOutput {
  id: string;
  peaks: number[];
  error?: string;
}

self.onmessage = async (e: MessageEvent<WorkerInput>) => {
  const { id, arrayBuffer, peakCount = 200 } = e.data;

  try {
    const ctx = new OfflineAudioContext(1, 1, 44100);
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const channelData = decoded.getChannelData(0);

    const peaks: number[] = [];
    const blockSize = Math.max(1, Math.floor(channelData.length / peakCount));

    for (let i = 0; i < peakCount; i++) {
      let max = 0;
      const start = i * blockSize;
      const end = Math.min(start + blockSize, channelData.length);
      for (let j = start; j < end; j++) {
        const v = Math.abs(channelData[j] ?? 0);
        if (v > max) max = v;
      }
      peaks.push(max);
    }

    const response: WorkerOutput = { id, peaks };
    self.postMessage(response);
  } catch (err) {
    const response: WorkerOutput = {
      id,
      peaks: [],
      error: err instanceof Error ? err.message : 'Unknown error',
    };
    self.postMessage(response);
  }
};

export {};
