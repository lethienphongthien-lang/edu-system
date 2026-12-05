export {
  SSO_COOKIE, SSO_DAYS, SSO_MAX_DAYS,
  ssoEnabled, signSso, verifySso, renewSso, ssoMatchesPassword,
  ssoSetCookie, ssoClearCookie, ssoSkipValue, safeNext,
} from "./sso.ts";
export type { SsoPayload, CookieSpec } from "./sso.ts";
