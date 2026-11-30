'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

type PresetRequest = { id: string; revision: number };
const BudgetPresetContext = createContext({
  preset: null as PresetRequest | null,
  loadPreset: (_id: string) => {},
});

export function RetirementBudgetPresets({ children }: { children: ReactNode }) {
  const [preset, setPreset] = useState<PresetRequest | null>(null);
  return <BudgetPresetContext.Provider value={{
    preset,
    loadPreset: id => setPreset(previous => ({ id, revision: (previous?.revision ?? 0) + 1 })),
  }}>{children}</BudgetPresetContext.Provider>;
}

export const useRetirementBudgetPreset = () => useContext(BudgetPresetContext);

export function LoadBudgetPreset({ id, label }: { id: string; label: string }) {
  const { loadPreset } = useRetirementBudgetPreset();
  return <a href="#affordability" className="retirement-action retirement-action-secondary" onClick={() => loadPreset(id)}>Use this budget<span className="retirement-sr-only"> for {label}</span></a>;
}
