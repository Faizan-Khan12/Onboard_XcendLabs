import { useEffect, useRef, useCallback } from 'react';
import { supabase } from './supabase';

export function usePolling(fetchFn, intervalMs = 10000, deps = []) {
  const intervalRef = useRef(null);
  const fetchRef = useRef(fetchFn);
  fetchRef.current = fetchFn;

  useEffect(() => {
    fetchRef.current();
    intervalRef.current = setInterval(() => fetchRef.current(), intervalMs);
    return () => clearInterval(intervalRef.current);
  }, [intervalMs, ...deps]);
}

export function useRealtimeChannel(channelName, event, callback) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    if (!supabase) return;
    const channel = supabase.channel(channelName)
      .on('broadcast', { event }, (payload) => {
        callbackRef.current(payload);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [channelName, event]);
}
