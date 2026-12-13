import { useEffect, useState } from "react";
import { AuthContext } from "./authContext";

const API_URL = "http://localhost:5001/api";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(
    localStorage.getItem("arkaz-token")
  );
  const [loading, setLoading] = useState(true);

  // Verify existing session
  useEffect(() => {
    const verifyUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/auth/me`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Session expired.");
        }

        setUser(data.user);
      } catch {
        localStorage.removeItem("arkaz-token");
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    verifyUser();
  }, [token]);

  // Login
  const login = async (email, password) => {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Login failed.");
    }

    localStorage.setItem("arkaz-token", data.token);

    setToken(data.token);
    setUser(data.user);

    return data.user;
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("arkaz-token");
    setToken(null);
    setUser(null);
  };

  return (
  <AuthContext.Provider
    value={{
      user,
      token,
      loading,
      login,
      logout,
      isAuthenticated: Boolean(user && token),
    }}
  >
    {children}
  </AuthContext.Provider>
);
}