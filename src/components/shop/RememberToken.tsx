"use client";

import { useEffect } from "react";
import { saveToken } from "./cart";

/** Guarda en este dispositivo el enlace privado para mostrarlo en "Mis pedidos". */
export default function RememberToken({ kind, token }: { kind: "requests" | "orders"; token: string }) {
  useEffect(() => saveToken(kind, token), [kind, token]);
  return null;
}
