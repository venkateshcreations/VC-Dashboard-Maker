import { profileDataset } from '@/services/dataProfiler';
import { filterRows, sortRows, groupAndAggregate } from '@/services/dataTransformer';
import { AggregationType, Dataset, WidgetFilter } from '@/types';

type WorkerMessage =
  | {
      id: string;
      action: 'profile';
      payload: { datasetId: string; name: string; format: string; rows: Record<string, unknown>[] };
    }
  | {
      id: string;
      action: 'filter';
      payload: { dataset: Dataset; filters: WidgetFilter[] };
    }
  | {
      id: string;
      action: 'sort';
      payload: { dataset: Dataset; column: string; direction: 'asc' | 'desc' };
    }
  | {
      id: string;
      action: 'aggregate';
      payload: {
        dataset: Dataset;
        groupBy: string[];
        aggregations: { column: string; aggregation: AggregationType; alias?: string }[];
      };
    };

self.onmessage = (event: MessageEvent<WorkerMessage>) => {
  const msg = event.data;
  try {
    if (msg.action === 'profile') {
      const result = profileDataset(
        msg.payload.datasetId,
        msg.payload.name,
        msg.payload.format,
        msg.payload.rows
      );
      self.postMessage({ id: msg.id, ok: true, result });
    } else if (msg.action === 'filter') {
      const result = filterRows(msg.payload.dataset, msg.payload.filters);
      self.postMessage({ id: msg.id, ok: true, result });
    } else if (msg.action === 'sort') {
      const result = sortRows(msg.payload.dataset, msg.payload.column, msg.payload.direction);
      self.postMessage({ id: msg.id, ok: true, result });
    } else if (msg.action === 'aggregate') {
      const result = groupAndAggregate(
        msg.payload.dataset,
        msg.payload.groupBy,
        msg.payload.aggregations
      );
      self.postMessage({ id: msg.id, ok: true, result });
    }
  } catch (err) {
    self.postMessage({
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : 'Worker processing failed',
    });
  }
};
