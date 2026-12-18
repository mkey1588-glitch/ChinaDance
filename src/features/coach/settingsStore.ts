import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CoachSettings } from './types';

export const DEFAULT_COACH_SETTINGS: CoachSettings = {
  mirrorDefault: true,
  cameraFacing: 'user',
  audioEnabled: true,
  autoDemoFallback: true,
  llmEnabled: false,
  llmEndpoint: 'https://api.openai.com/v1',
  llmModel: 'gpt-4o-mini',
  llmApiKey: '',
};

interface CoachSettingsStore extends CoachSettings {
  updateSettings: (patch: Partial<CoachSettings>) => void;
  resetLlmConfig: () => void;
  resetAllSettings: () => void;
}

export const useCoachSettings = create<CoachSettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_COACH_SETTINGS,
      updateSettings: (patch) => set((state) => ({ ...state, ...patch })),
      resetLlmConfig: () =>
        set({
          llmEnabled: false,
          llmEndpoint: DEFAULT_COACH_SETTINGS.llmEndpoint,
          llmModel: DEFAULT_COACH_SETTINGS.llmModel,
          llmApiKey: '',
        }),
      resetAllSettings: () => set({ ...DEFAULT_COACH_SETTINGS }),
    }),
    {
      name: 'wuyun_coach_settings_v1',
      version: 1,
    },
  ),
);
