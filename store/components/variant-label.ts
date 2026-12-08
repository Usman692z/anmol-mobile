export const variantLabel = (v: { storage: string | null; ram: string | null; color: string | null }) =>
  [v.storage, v.ram && `${v.ram} RAM`, v.color].filter(Boolean).join(" · ") || null;
