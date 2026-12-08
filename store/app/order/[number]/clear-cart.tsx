"use client";
import { useEffect } from "react";
import { useStore } from "@/components/store-provider";

export function ClearCart() {
  const { ready, clear } = useStore();
  useEffect(() => {
    if (ready) clear();
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps -- once, after the cart has loaded
  return null;
}
