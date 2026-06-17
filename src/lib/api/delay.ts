export const delay = (ms = 250 + Math.random() * 150) =>
  new Promise<void>((r) => setTimeout(r, ms));
