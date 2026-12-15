
import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  me,
  login as apiLogin,
  updateMe,
} from "../services/api";

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (localStorage.getItem("arms_access")) {
      me()
        .then(setUser)
        .catch(() => {
          localStorage.removeItem("arms_access");
          localStorage.removeItem("arms_refresh");
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const signIn = async (username, password) => {
    await apiLogin(username, password);

    const account = await me();
    const selected = localStorage.getItem("arms_institution");

    // Only institution-based accounts must match the selected university.
    if (
      account.role !== "platform_admin" &&
      !account.is_superuser &&
      selected &&
      String(account.institution) !== String(selected)
    ) {
      localStorage.removeItem("arms_access");
      localStorage.removeItem("arms_refresh");

      throw new Error(
        "This account belongs to a different institution. Select the correct institution first."
      );
    }

    setUser(account);
    return account;
  };

  const updateProfile = async (payload) => {
    const updatedUser = await updateMe(payload);
    setUser(updatedUser);
    return updatedUser;
  };

  const refreshUser = async () => {
    const account = await me();
    setUser(account);
    return account;
  };

  const signOut = () => {
    localStorage.removeItem("arms_access");
    localStorage.removeItem("arms_refresh");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signOut,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
