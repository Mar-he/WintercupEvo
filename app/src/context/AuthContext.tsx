import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  InteractionRequiredAuthError,
  type AccountInfo,
} from "@azure/msal-browser";
import { getMsalInstance, loginRequest, tokenRequest } from "../services/auth/msalClient";

type AuthContextValue = {
  account: AccountInfo | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  getAccessToken: (scopes?: string[]) => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    if (typeof window === "undefined") {
      setIsLoading(false);
      return () => {
        isMounted = false;
      };
    }

    const bootstrap = async () => {
      const instance = getMsalInstance();
      try {
        await instance.initialize();
        const authResult = await instance.handleRedirectPromise();

        const resolvedAccount =
          authResult?.account ??
          instance.getActiveAccount() ??
          instance.getAllAccounts()[0] ??
          null;

        if (authResult?.account) {
          instance.setActiveAccount(authResult.account);
        } else if (resolvedAccount) {
          instance.setActiveAccount(resolvedAccount);
        }

        if (isMounted) {
          setAccount(resolvedAccount);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error ? err.message : "Authentication failed"
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void bootstrap();

    return () => {
      isMounted = false;
    };
  }, []);

  const signIn = useCallback(async () => {
    if (typeof window === "undefined") return;
    const instance = getMsalInstance();
    setError(null);
    await instance.loginRedirect({
      ...loginRequest,
      redirectUri: window.location.origin,
    });
  }, []);

  const signOut = useCallback(async () => {
    if (typeof window === "undefined") return;
    const instance = getMsalInstance();
    setError(null);
    await instance.logoutRedirect({
      account: instance.getActiveAccount() ?? account ?? undefined,
      postLogoutRedirectUri: window.location.origin,
    });
    setAccount(null);
  }, [account]);

  const getAccessToken = useCallback(
    async (scopes?: string[]) => {
      const instance = getMsalInstance();
      const activeAccount = account ?? instance.getActiveAccount();
      if (!activeAccount) {
        setError("No active session available");
        return null;
      }

      try {
        const tokenResponse = await instance.acquireTokenSilent({
          ...tokenRequest,
          scopes: scopes ?? tokenRequest.scopes,
          account: activeAccount,
        });
        setError(null);
        return tokenResponse.accessToken;
      } catch (err) {
        if (err instanceof InteractionRequiredAuthError) {
          if (typeof window !== "undefined") {
            await instance.loginRedirect({
              ...loginRequest,
              scopes: scopes ?? loginRequest.scopes,
            });
          }
        }
        setError(
          err instanceof Error ? err.message : "Failed to acquire access token"
        );
        return null;
      }
    },
    [account]
  );

  const value = useMemo(
    () => ({
      account,
      isAuthenticated: Boolean(account),
      isLoading,
      error,
      signIn,
      signOut,
      getAccessToken,
    }),
    [account, isLoading, error, signIn, signOut, getAccessToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
};

export const useIsAuthenticated = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated;
};
