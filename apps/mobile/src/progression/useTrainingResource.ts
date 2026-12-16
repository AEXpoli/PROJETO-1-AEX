import { useEffect, useState } from 'react';
import { trainingMessage, type ApiTrainingService } from '../services/apiTrainingService';
import { useProgress } from './ProgressProvider';

/** load must have a stable identity (module scope or useCallback). */
export function useTrainingResource<T>(id: string, load: (service: ApiTrainingService, id: string) => Promise<T>) {
  const { service } = useProgress();
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<{ id: string; service: ApiTrainingService; data?: T; error?: string }>({ id, service });
  useEffect(() => {
    let active = true;
    void load(service, id).then(data => { if (active) setState({ id, service, data }); })
      .catch(error => { if (active) setState({ id, service, error: trainingMessage(error) }); });
    return () => { active = false; };
  }, [id, load, service, retry]);
  const current = state.id === id && state.service === service;
  return { data: current ? state.data : undefined, error: current ? state.error : undefined, retry: () => {
    setState({ id, service }); setRetry(value => value + 1);
  } };
}
