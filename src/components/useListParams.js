import { useSearchParams } from "react-router-dom";

/**
 * Page, page size and filters of a server-side list, kept in the address
 * so that Back, a reload or a shared link shows the same list.
 */
export default function useListParams({ limit: defaultLimit = 20, ...defaults } = {}) {
  const [params, setParams] = useSearchParams();
  const current = Object.fromEntries(params);
  const values = { ...defaults, ...current };
  const page = Math.max(1, Number(values.page) || 1);
  const limit = Number(values.limit) || defaultLimit;

  const write = (next) =>
    setParams(
      Object.fromEntries(
        Object.entries(next).filter(([name, value]) => value !== undefined && value !== null && value !== "" && defaults[name] !== value)
      ),
      { replace: true }
    );

  /** New filters start again at page 1. */
  const change = (changes) => write({ ...current, page: undefined, ...changes });

  const setPage = (nextPage, nextLimit = limit) =>
    write({
      ...current,
      page: nextLimit === limit && nextPage > 1 ? String(nextPage) : undefined,
      limit: nextLimit !== defaultLimit ? String(nextLimit) : undefined,
    });

  return { values, page, limit, change, setPage };
}
