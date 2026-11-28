import { QueryClient, useQuery, useMutation } from "@tanstack/react-query";
import { useToast } from "../context/toast";

const KEY = "milkiyat_token";
export const getToken = () => localStorage.getItem(KEY);
export const setToken = (t) => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY));

export async function api(path, { method = "GET", body } = {}) {
  const token = getToken();
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: { ...(body && !isForm ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Check that it is running.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error || "Cannot reach the server. Check that it is running.");
    err.status = res.status;
    throw err;
  }
  return data;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20000,
      refetchOnWindowFocus: false,
      retry: (n, e) => n < 3 && !(e.status >= 400 && e.status < 500),
      queryFn: ({ queryKey }) => api(queryKey[0]),
    },
  },
});

export const useApi = (path, options = {}) => useQuery({ queryKey: [path], ...options, enabled: Boolean(path) && options.enabled !== false });

// Runs a change, shows the result as a toast, and refreshes what is on screen.
export function useAction(fn, { success, onSuccess, quiet } = {}) {
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data, vars) => {
      queryClient.invalidateQueries();
      const msg = typeof success === "function" ? success(data, vars) : success;
      if (msg) toast(msg, "good");
      onSuccess?.(data, vars);
    },
    onError: (e) => { queryClient.invalidateQueries(); if (!quiet) toast(e.message, "bad"); },
  });
}
