/* Whether the new bodies are being tried out (see the Settings page): a man, a woman, or nobody, and everyone's as they were. It's
   only held here, for what's drawn to ask; it's kept on the device by ui/newlook.ts. */
export type NewLook = 'off' | 'him' | 'her';
export const trying: { look: NewLook } = { look: 'off' };
export const isTrying = () => trying.look !== 'off';
