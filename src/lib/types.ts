export interface Character {
  name: string;
  description: string;
  role: string;
}

export interface CharacterIdentifyResponse {
  characters: Character[];
}

export interface PersonalityTraits {
  openness: number;
  conscientiousness: number;
  extraversion: number;
  agreeableness: number;
  neuroticism: number;
}

export interface EmotionState {
  primary: string;
  secondary: string;
  intensity: number;
  valence: number;
  arousal: number;
}

export interface MusicParameters {
  tempo: number;
  key: string;
  mode: string;
  scale: string;
  timeSignature: string;
  dynamics: string;
  texture: string;
  instruments: string[];
  mood: string;
  genre: string;
  description: string;
}

export interface EmotionAnalysisResponse {
  character: string;
  personality: PersonalityTraits;
  emotions: EmotionState;
  music: MusicParameters;
  analysis: string;
}

export interface AnalyzeRequest {
  text: string;
  character?: string;
}

