export interface Character {
  id: string;
  name: string;
  imageUrl: string;
  base64Data?: string;
  outfit?: string; // 의상 정보
  hair?: string;   // 헤어 스타일 정보
  props?: string;  // 주요 소품 정보
}

export interface MusicTrack {
  id: string;
  name: string;
  url: string;
  file: File;
}

export interface BackgroundAsset {
  id: string;
  name: string;
  imageUrl: string;
}

export interface Shortcut {
  id: string;
  name: string;
  url: string;
}

export interface Scene {
  id: string;
  timeIndex: number; // in seconds
  topic: string;
  direction: string;
  dialogue: string;
  imageUrl: string | null;
  videoUrl?: string | null; // 생성된 영상 데이터 (base64)
  characterIds?: string[]; // IDs of characters in this specific scene
  cameraShot?: string; // e.g., CU, MS, WS, FS
  cameraAngle?: string; // e.g., Eye Level, Low Angle, High Angle
  aspectRatio?: "1:1" | "3:4" | "4:3" | "9:16" | "16:9"; // 화면 비율 추가
  visualStyle?: string; // K-Drama Visual Style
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

export const SCENE_INTERVAL = 5; // 5 seconds