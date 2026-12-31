// The client-demo build deliberately uses separate local storage and no provider.
export const PORTAL_MODE = import.meta.env?.MODE === 'portal';
export const INTELLIGENCE_MODE = import.meta.env?.MODE === 'intelligence';
export const DEMO_MODE = import.meta.env?.MODE === 'demo' || PORTAL_MODE || INTELLIGENCE_MODE;
