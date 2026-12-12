'use client';
import { useEffect, useState } from 'react';
import type { ReportEnvelope, SavedReport } from '@/lib/types';

export function useReport(id: string) {
  const [envelope, setEnvelope] = useState<ReportEnvelope | null>(null),
    [saved, setSaved] = useState<SavedReport | null>(null);
  const [error, setError] = useState(''),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    async function load() {
      setLoading(true);
      setError('');
      setSaved(null);
      setEnvelope(null);
      try {
        const local = sessionStorage.getItem(`wrapped:${id}`);
        if (local) {
          const value = JSON.parse(local) as ReportEnvelope;
          if (
            value.report?.id === id &&
            value.receipt &&
            (value.report.source === 'public' || value.report.source === 'oauth')
          ) {
            if (alive) setEnvelope(value);
            return;
          }
        }
        const response = await fetch(`/api/reports/${encodeURIComponent(id)}`);
        const data = await response.json();
        if (!response.ok)
          throw new Error(
            response.status === 401
              ? 'Sign in to open your saved report. Unsaved reports are available only in the browser tab where they were created.'
              : data.error,
          );
        if (alive) {
          setSaved(data.report);
          setEnvelope({ report: data.report.payload, receipt: '' });
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : 'This report could not be loaded.');
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => {
      alive = false;
    };
  }, [id]);
  return { envelope, saved, setSaved, error, loading };
}
