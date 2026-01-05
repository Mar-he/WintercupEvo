import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  resetMsalInstanceForTests,
  setMsalInstanceForTests,
} from "../services/auth/msalClient";
import { AuthProvider, useAuth } from "./AuthContext";

vi.mock("@azure/msal-browser", () => {
  class PublicClientApplicationMock {
    initialize = vi.fn().mockResolvedValue(undefined);
    handleRedirectPromise = vi.fn().mockResolvedValue(null);
    getActiveAccount = vi.fn().mockReturnValue(null);
    getAllAccounts = vi.fn().mockReturnValue([]);
    setActiveAccount = vi.fn();
    loginRedirect = vi.fn().mockResolvedValue(undefined);
    logoutRedirect = vi.fn().mockResolvedValue(undefined);
    acquireTokenSilent = vi.fn().mockResolvedValue({ accessToken: "token" });
  }

  return {
    PublicClientApplication: PublicClientApplicationMock,
    BrowserCacheLocation: { LocalStorage: "localStorage" },
    InteractionRequiredAuthError: class InteractionRequiredAuthError extends Error {},
  };
});

type MockMsalInstance = {
  initialize: ReturnType<typeof vi.fn>;
  handleRedirectPromise: ReturnType<typeof vi.fn>;
  getActiveAccount: ReturnType<typeof vi.fn>;
  getAllAccounts: ReturnType<typeof vi.fn>;
  setActiveAccount: ReturnType<typeof vi.fn>;
  loginRedirect: ReturnType<typeof vi.fn>;
  logoutRedirect: ReturnType<typeof vi.fn>;
  acquireTokenSilent: ReturnType<typeof vi.fn>;
};

const TestConsumer = () => {
  const { isAuthenticated, isLoading, signIn, signOut, account } = useAuth();

  if (isLoading) {
    return <div>loading</div>;
  }

  return (
    <div>
      <div data-testid="auth-state">
        {isAuthenticated ? "authenticated" : "anonymous"}
      </div>
      <div data-testid="account-name">{account?.username ?? "none"}</div>
      <button onClick={signIn}>login</button>
      <button onClick={signOut}>logout</button>
    </div>
  );
};

const renderWithProvider = () =>
  render(
    <AuthProvider>
      <TestConsumer />
    </AuthProvider>
  );

const createMockMsal = (): MockMsalInstance => ({
  initialize: vi.fn().mockResolvedValue(undefined),
  handleRedirectPromise: vi.fn().mockResolvedValue(null),
  getActiveAccount: vi.fn().mockReturnValue(null),
  getAllAccounts: vi.fn().mockReturnValue([]),
  setActiveAccount: vi.fn(),
  loginRedirect: vi.fn().mockResolvedValue(undefined),
  logoutRedirect: vi.fn().mockResolvedValue(undefined),
  acquireTokenSilent: vi.fn().mockResolvedValue({ accessToken: "token" }),
});

let mockMsal: MockMsalInstance;

beforeEach(() => {
  mockMsal = createMockMsal();
  setMsalInstanceForTests(mockMsal as unknown as any);
});

afterEach(() => {
  resetMsalInstanceForTests();
});

describe("AuthProvider", () => {
  it("marks the user authenticated when redirect returns an account", async () => {
    const account = {
      homeAccountId: "home",
      localAccountId: "local",
      tenantId: "tenant",
      environment: "env",
      username: "user@example.com",
      name: "User Example",
    };

    mockMsal.handleRedirectPromise.mockResolvedValue({ account });

    renderWithProvider();

    expect(await screen.findByTestId("auth-state")).toHaveTextContent(
      "authenticated"
    );
    expect(mockMsal.setActiveAccount).toHaveBeenCalledWith(account);
    expect(screen.getByTestId("account-name")).toHaveTextContent("user@example.com");
  });

  it("invokes loginRedirect when signIn is triggered", async () => {
    renderWithProvider();
    const user = userEvent.setup();

    await waitFor(() => expect(screen.queryByText("loading")).toBeNull());

    await user.click(screen.getByText("login"));
    expect(mockMsal.loginRedirect).toHaveBeenCalledTimes(1);
  });

  it("invokes logoutRedirect when signOut is triggered", async () => {
    const account = {
      homeAccountId: "home",
      localAccountId: "local",
      tenantId: "tenant",
      environment: "env",
      username: "user@example.com",
      name: "User Example",
    };

    mockMsal.getActiveAccount.mockReturnValue(account);
    mockMsal.handleRedirectPromise.mockResolvedValue({ account });

    renderWithProvider();
    const user = userEvent.setup();

    await screen.findByTestId("auth-state");
    await user.click(screen.getByText("logout"));

    expect(mockMsal.logoutRedirect).toHaveBeenCalledTimes(1);
  });
});
