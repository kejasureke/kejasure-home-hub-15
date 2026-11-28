/** Guests browse freely; contacting someone opens sign-up/login on demand. */
export const SIGN_IN_EVENT = "kejasure-sign-in";
export const openSignIn = () => window.dispatchEvent(new Event(SIGN_IN_EVENT));
