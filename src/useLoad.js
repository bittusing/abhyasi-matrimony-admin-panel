import { useCallback, useEffect, useRef, useState } from "react";
import { admin } from "./api";

// Answers seen before: a page shows them at once and refreshes in the background.
const cache = new Map();
const remember = (key, value) => {
  cache.delete(key);
  cache.set(key, value);
  if (cache.size > 80) cache.delete(cache.keys().next().value);
};

/** Loads one address of the admin API, and again whenever its parameters change. No path: nothing is loaded. */
export default function useLoad(path, params) {
  const key = JSON.stringify(params || {});
  const id = `${path}?${key}`;
  const [data, setData] = useState(() => cache.get(id) || null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(Boolean(path) && !cache.has(id));
  // Only the answer to the latest question counts
  const latest = useRef(0);

  const reload = useCallback(async () => {
    if (!path) return;
    const request = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const answer = await admin.get(path, JSON.parse(key));
      remember(`${path}?${key}`, answer);
      if (request === latest.current) setData(answer);
    } catch (err) {
      if (request === latest.current) setError(err.message);
    }
    if (request === latest.current) setLoading(false);
  }, [path, key]);

  useEffect(() => {
    const seen = cache.get(`${path}?${key}`);
    // Keep the old rows on screen while new ones load, unless these were seen before
    if (seen) setData(seen);
    if (!path) setData(null);
    reload();
    return () => {
      latest.current += 1;
    };
  }, [reload, path, key]);

  return { data, error, loading, reload };
}
