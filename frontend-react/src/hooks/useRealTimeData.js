import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Custom hook for real-time data fetching with polling
 * @param {Function} fetchFunction - The function to call to fetch data
 * @param {Object} options - Configuration options
 * @param {number} options.interval - Polling interval in milliseconds (default: 10000 - 10 seconds)
 * @param {boolean} options.enabled - Whether polling is enabled (default: true)
 * @param {Array} options.deps - Dependencies that should trigger a refetch
 */
export function useRealTimeData(fetchFunction, options = {}) {
  const { 
    interval = 10000, // 10 seconds default
    enabled = true,
    deps = []
  } = options;

  const [lastUpdated, setLastUpdated] = useState(null);
  const [isPolling, setIsPolling] = useState(false);
  const intervalRef = useRef(null);
  const fetchRef = useRef(fetchFunction);

  // Keep fetch function ref updated
  useEffect(() => {
    fetchRef.current = fetchFunction;
  }, [fetchFunction]);

  const refetch = useCallback(async () => {
    setIsPolling(true);
    try {
      await fetchRef.current();
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Real-time fetch error:', error);
    } finally {
      setIsPolling(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    // Initial fetch
    refetch();

    // Set up polling interval
    intervalRef.current = setInterval(refetch, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, interval, refetch, ...deps]);

  return {
    lastUpdated,
    isPolling,
    refetch
  };
}

/**
 * Format last updated time as relative string
 */
export function formatLastUpdated(date) {
  if (!date) return '';
  
  const now = new Date();
  const diff = Math.floor((now - date) / 1000);
  
  if (diff < 5) return 'Just now';
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  
  return date.toLocaleTimeString();
}

export default useRealTimeData;
