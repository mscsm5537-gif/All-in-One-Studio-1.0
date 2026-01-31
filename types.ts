
export interface Character {
  id: string;
  name: string;
  imageUrl: string;
  base64Data?: string;
  outfit?: string;
  hair?: string;
  props?: string;
}

export interface MusicTrack {
  id: string;
  name: string;
  url: string;
  file: File;
}

export interface Shortcut {
  id: string;
  name: string;
  url: string;
}

export interface Scene {
  id: string;
  timeIndex: number;
  topic: string;
  direction: string;
  dialogue: string;
  imageUrl: string | null;
  videoUrl?: string | null;
  characterIds?: string[];
  cameraShot?: string;
  cameraAngle?: string;
  aspectRatio?: "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
  visualStyle?: string;
  videoPrompt?: {
    kr: string;
    en: string;
  };
  isGenerating?: boolean;
  isAnalyzingPrompt?: boolean;
}

export enum Duration {
  THIRTY_SEC = 30,
  ONE_MIN = 60,
  THREE_MIN = 180,
  FIVE_MIN = 300,
  TEN_MIN = 600,
  FIFTEEN_MIN = 900
}

export const SCENE_INTERVAL = 5;
