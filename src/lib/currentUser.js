// Remembers who is logged in while the person moves between pages, so each page can show
// right away instead of waiting for the server. It lives only in the browser's memory:
// closing or reloading the tab clears it, and logging out clears it too.
let current = null;

export const getCurrentUser = () => current;
export const setCurrentUser = (user) => { current = user; };