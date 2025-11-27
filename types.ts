export interface FortuneAnalysis {
  thienDinh: string; // Trán - Trí tuệ/Sự nghiệp
  taiBach: string;   // Mũi - Tài lộc
  phuThe: string;    // Mắt/Miệng - Tình duyên
  tongQuan: string;  // Lời phán chung
}

export interface BiometricAnalysis {
  estimatedAge: number;
  beautyScore: number;
  lifeQuote: string;
  archetype: string;
  fortune: FortuneAnalysis; // Added fortune telling data
}

export enum ScanState {
  LOADING_MODEL = 'LOADING_MODEL',
  SEARCHING = 'SEARCHING',   // Looking for face
  LOCKED = 'LOCKED',         // Face found
  GATHERING = 'GATHERING',   // New: Collecting multiple data points/angles
  SCANNING = 'SCANNING',     // Sending to Gemini (VR Loading Screen)
  COMPLETE = 'COMPLETE',     // Showing results AR style
  ERROR = 'ERROR'
}

export interface FaceData {
  landmarks: { x: number; y: number; z: number }[];
  boundingBox: { x: number; y: number; width: number; height: number };
}