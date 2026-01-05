import { BrowserCacheLocation, PublicClientApplication, type BrowserConfiguration } from "@azure/msal-browser";

const clientId = "bb2ed068-47a8-4824-8f94-a925b72bd794";
const tenantId = "32b296c3-3951-4d3f-b0c5-dd086a32de3a";

const baseConfig: BrowserConfiguration = {
  auth: {
    clientId,
    authority: `https://login.microsoftonline.com/${tenantId}`,
    redirectUri: "/",
    postLogoutRedirectUri: "/",
  },
  cache: {
    cacheLocation: BrowserCacheLocation.LocalStorage,
    storeAuthStateInCookie: false,
  },
};

const resolveRedirectUri = () => {
  if (typeof window === "undefined") {
    return "/";
  }
  return window.location.origin;
};

let msalInstance: PublicClientApplication | null = null;

export const loginRequest = { scopes: ["User.Read"] };
export const tokenRequest = { scopes: ["User.Read"] };

export function getMsalInstance() {
  if (!msalInstance) {
    msalInstance = new PublicClientApplication({
      ...baseConfig,
      auth: {
        ...baseConfig.auth,
        redirectUri: resolveRedirectUri(),
        postLogoutRedirectUri: resolveRedirectUri(),
      },
    });
  }
  return msalInstance;
}

export function resetMsalInstanceForTests() {
  msalInstance = null;
}

export function setMsalInstanceForTests(instance: PublicClientApplication | null) {
  msalInstance = instance;
}
