import { createContext, useContext, useState } from "react";
import { api, getToken, setToken, queryClient, useApi } from "../lib/api";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [token, setTok] = useState(getToken);
  const me = useApi(token ? "/auth/me" : null, {
    queryFn: async () => {
      try {
        return await api("/auth/me");
      } catch (e) {
        if (e.status === 401) { setToken(null); setTok(null); }
        throw e;
      }
    },
  });

  const enter = async (path, body) => {
    const r = await api(path, { method: "POST", body });
    queryClient.clear();
    setToken(r.token);
    queryClient.setQueryData(["/auth/me"], { user: r.user, unread: 0 });
    setTok(r.token);
    return r.user;
  };
  const logout = () => {
    // A full reload, so nothing of this account stays in memory or history state.
    setToken(null);
    window.location.assign("/");
  };

  const user = token ? me.data?.user || null : null;
  return (
    <Ctx.Provider value={{ user, unread: me.data?.unread || 0, loading: Boolean(token) && !me.data && !me.isError, offline: Boolean(token) && me.isError, login: (b) => enter("/auth/login", b), signup: (b) => enter("/auth/signup", b), logout }}>
      {children}
    </Ctx.Provider>
  );
}
