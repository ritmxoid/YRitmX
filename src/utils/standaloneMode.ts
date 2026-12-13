export const IS_STANDALONE_OFFLINE: boolean =
  import.meta.env.VITE_OFFLINE_STANDALONE === 'true' ||
  (typeof window !== 'undefined' && window.location?.protocol === 'file:');
