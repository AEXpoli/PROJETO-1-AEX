'use client';

import { useEffect } from 'react';
import { DRAFT_STORAGE_KEY } from './exerciseDraftKey';

/** Depois de publicar, apaga o rascunho guardado no navegador. */
export function ClearExerciseDraft() {
  useEffect(() => { window.localStorage.removeItem(DRAFT_STORAGE_KEY); }, []);
  return null;
}
