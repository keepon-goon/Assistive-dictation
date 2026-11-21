import { useState } from 'react';

export function useMockCollection<T>(key: string, initial: T[]) {
  const [items, setItems] = useState<T[]>(() => {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : initial;
  });
  function save(next: T[]) {
    localStorage.setItem(key, JSON.stringify(next));
    setItems(next);
  }
  return [items, save] as const;
}
