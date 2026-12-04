const EDIT_LIMIT_MINUTES = 20;
const EDIT_LIMIT_MS = EDIT_LIMIT_MINUTES * 60 * 1000;

export function useChatTimer() {
  const isMessageEditable = (createdAt: string | Date): boolean => {
    if (!createdAt) return false;
    const createdTime = new Date(createdAt).getTime();
    const currentTime = new Date().getTime();
    return currentTime - createdTime <= EDIT_LIMIT_MS;
  };

  const getRemainingSeconds = (createdAt: string | Date): number => {
    if (!createdAt) return 0;
    const createdTime = new Date(createdAt).getTime();
    const currentTime = new Date().getTime();
    const remaining = EDIT_LIMIT_MS - (currentTime - createdTime);
    return remaining > 0 ? Math.floor(remaining / 1000) : 0;
  };

  return {
    isMessageEditable,
    getRemainingSeconds,
    EDIT_LIMIT_MINUTES,
  };
}