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

  // Save authentication session
  const saveSession = (data) => {
    localStorage.setItem("arkaz-token", data.token);
    setToken(data.token);
    setUser(data.user);

    return data.user;
  };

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

    return saveSession(data);
  };

  // Customer Registration
  const register = async (name, email, password) => {
    const response = await fetch(`${API_URL}/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Registration failed.");
    }

    return saveSession(data);
  };

  // Update Customer Profile
  const updateProfile = async (name) => {
    if (!token) {
      throw new Error("You must be logged in.");
    }

    const response = await fetch(`${API_URL}/auth/profile`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to update profile.");
    }

    setUser((prev) => ({
      ...prev,
      ...data.user,
    }));

    return data.user;
  };

  // Change Customer Password
  const changePassword = async (
    currentPassword,
    newPassword,
    confirmPassword
  ) => {
    if (!token) {
      throw new Error("You must be logged in.");
    }

    const response = await fetch(`${API_URL}/auth/change-password`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        currentPassword,
        newPassword,
        confirmPassword,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to change password.");
    }

    return data;
  };

  // Upload or Replace Avatar
  const uploadAvatar = async (file) => {
    if (!file) {
      throw new Error("Please select an image.");
    }

    if (!token) {
      throw new Error("You must be logged in.");
    }

    const formData = new FormData();
    formData.append("avatar", file);

    const response = await fetch(`${API_URL}/auth/avatar`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to upload profile photo.");
    }

    setUser((prev) => ({
      ...prev,
      ...data.user,
    }));

    return data.user;
  };

  // Remove Avatar
  const removeAvatar = async () => {
    if (!token) {
      throw new Error("You must be logged in.");
    }

    const response = await fetch(`${API_URL}/auth/avatar`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to remove profile photo.");
    }

    setUser((prev) => ({
      ...prev,
      ...data.user,
    }));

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
        register,
        updateProfile,
        changePassword,
        logout,
        uploadAvatar,
        removeAvatar,
        isAuthenticated: Boolean(user && token),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}