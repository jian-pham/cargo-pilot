/** Checks made before a call. Each returns a key of `fieldErrors`, the same one the backend would answer with. */
export const required = ({ value }: { value: string }) => (value.trim() ? undefined : 'NotBlank');
