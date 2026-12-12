import { Dataset } from '@/types';
import { profileDataset } from './dataProfiler';

export async function profileDatasetAsync(
  id: string,
  name: string,
  format: string,
  rows: Record<string, unknown>[]
): Promise<Dataset> {
  if (typeof Worker === 'undefined' || rows.length < 5000) {
    return profileDataset(id, name, format, rows);
  }

  return new Promise((resolve) => {
    try {
      const worker = new Worker(new URL('../workers/dataWorker.ts', import.meta.url), {
        type: 'module',
      });
      const reqId = `${Date.now()}-${Math.random()}`;
      worker.onmessage = (e) => {
        worker.terminate();
        if (e.data?.ok) resolve(e.data.result);
        else resolve(profileDataset(id, name, format, rows));
      };
      worker.onerror = () => {
        worker.terminate();
        resolve(profileDataset(id, name, format, rows));
      };
      worker.postMessage({
        id: reqId,
        action: 'profile',
        payload: { datasetId: id, name, format, rows },
      });
    } catch {
      resolve(profileDataset(id, name, format, rows));
    }
  });
}
