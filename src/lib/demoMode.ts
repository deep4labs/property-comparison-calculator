// The client-demo build deliberately uses separate local storage and no provider.
export const PORTAL_MODE = import.meta.env?.MODE === 'portal';
export const DEMO_MODE = import.meta.env?.MODE === 'demo' || PORTAL_MODE;
