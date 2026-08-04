"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEMO_PERSONAS, getPersona, type PersonaId } from "@/config/personas";

type PersonaState = {
  personaId: PersonaId;
  setPersona: (id: PersonaId) => void;
  persona: () => (typeof DEMO_PERSONAS)[number];
};

export const usePersonaStore = create<PersonaState>()(
  persist(
    (set, get) => ({
      personaId: "guest",
      setPersona: (personaId) => set({ personaId }),
      persona: () => getPersona(get().personaId),
    }),
    { name: "gatehop-persona" },
  ),
);
