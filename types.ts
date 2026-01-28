export interface Slide {
  id: number;
  title: string;
  content: string[];
  visualPrompt: string;
  imageUrl?: string;
  isLoadingImage: boolean;
}

export interface InfographicData {
  topic: string;
  slides: Slide[];
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  GENERATING_IMAGES = 'GENERATING_IMAGES',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export enum Platform {
  LINKEDIN = 'LinkedIn',
  INSTAGRAM = 'Instagram',
  FACEBOOK = 'Facebook',
  YOUTUBE = 'YouTube Community'
}

export interface SocialPostStatus {
  platform: Platform;
  status: 'idle' | 'posting' | 'success' | 'error';
}