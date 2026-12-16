import { useCallback, useEffect, useRef, useState } from "react";
import { admin } from "./api";

/** Loads one address of the admin API and again whenever its parameters change. */
export default function useLoad(path, params) {
  const key = JSON.stringify(params || {});
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  // Only the answer to the latest question counts
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const answer = await admin.get(path, JSON.parse(key));
      if (request === latest.current) setData(answer);
    } catch (err) {
      if (request === latest.current) setError(err.message);
    }
    if (request === latest.current) setLoading(false);
  }, [path, key]);

  useEffect(() => {
    reload();
    return () => {
      latest.current += 1;
    };
  }, [reload]);

  return { data, error, loading, reload };
}
