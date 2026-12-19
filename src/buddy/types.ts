export type BuddyGender = 'male' | 'female';

export type BuddyBottomStyle = 'trousers' | 'skirt';

export type CommuteVehicle = 'car' | 'motorcycle';

export type BuddyLifecycleScene =
  | 'idle'
  | 'login'
  | 'work'
  | 'overloaded'
  | 'creative'
  | 'greeting'
  | 'achievement'
  | 'logout';

export type BuddyExpression =
  | 'neutral'
  | 'happy'
  | 'sad'
  | 'angry'
  | 'confused'
  | 'dancing';

export type WeatherMode =
  | 'clear'
  | 'summer'
  | 'rainy'
  | 'winter'
  | 'late'
  | 'vacation';

export interface BuddyColors {
  coat: string;
  shirt: string;
  bottom: string;
  accent: string;
}

export interface BuddyConfig {
  enabled: boolean;
  gender: BuddyGender;
  name: string;
  colors: BuddyColors;
  femaleBlazer: boolean;
  femaleBottomStyle: BuddyBottomStyle;
  femaleGlasses: boolean;
  vehicle: CommuteVehicle;
}

export interface WeatherData {
  temperatureC: number;
  weatherCode: number;
  precipitationMm: number;
  locationLabel: string;
  mode: WeatherMode;
  conditionText: string;
  isFallback: boolean;
  fetchedAt: number;
}

export const DEFAULT_MALE_COLORS: BuddyColors = {
  coat: '#1E293B',
  shirt: '#F8FAFC',
  bottom: '#0F172A',
  accent: '#1A73E8',
};

export const DEFAULT_FEMALE_COLORS: BuddyColors = {
  coat: '#1E3A5F',
  shirt: '#E0F2FE',
  bottom: '#1E293B',
  accent: '#0284C7',
};

export const DEFAULT_BUDDY_CONFIG: BuddyConfig = {
  enabled: true,
  gender: 'male',
  name: 'Alex',
  colors: { ...DEFAULT_MALE_COLORS },
  femaleBlazer: true,
  femaleBottomStyle: 'skirt',
  femaleGlasses: false,
  vehicle: 'car',
};

export const BUDDY_STORAGE_KEY = 'attenzo_corpbuddy_config';

export function loadBuddyConfig(): BuddyConfig {
  try {
    const raw = localStorage.getItem(BUDDY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_BUDDY_CONFIG, colors: { ...DEFAULT_MALE_COLORS } };
    const parsed = JSON.parse(raw) as Partial<BuddyConfig>;
    const gender: BuddyGender = parsed.gender === 'female' ? 'female' : 'male';
    const baseColors = gender === 'female' ? DEFAULT_FEMALE_COLORS : DEFAULT_MALE_COLORS;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      gender,
      name:
        typeof parsed.name === 'string' && parsed.name.trim().length > 0
          ? parsed.name.trim().slice(0, 24)
          : gender === 'female'
            ? 'Maya'
            : 'Alex',
      colors: {
        coat: typeof parsed.colors?.coat === 'string' ? parsed.colors.coat : baseColors.coat,
        shirt: typeof parsed.colors?.shirt === 'string' ? parsed.colors.shirt : baseColors.shirt,
        bottom:
          typeof parsed.colors?.bottom === 'string' ? parsed.colors.bottom : baseColors.bottom,
        accent:
          typeof parsed.colors?.accent === 'string' ? parsed.colors.accent : baseColors.accent,
      },
      femaleBlazer: typeof parsed.femaleBlazer === 'boolean' ? parsed.femaleBlazer : true,
      femaleBottomStyle: parsed.femaleBottomStyle === 'trousers' ? 'trousers' : 'skirt',
      femaleGlasses: typeof parsed.femaleGlasses === 'boolean' ? parsed.femaleGlasses : false,
      vehicle: parsed.vehicle === 'motorcycle' ? 'motorcycle' : 'car',
    };
  } catch {
    return { ...DEFAULT_BUDDY_CONFIG, colors: { ...DEFAULT_MALE_COLORS } };
  }
}

export function saveBuddyConfig(config: BuddyConfig): void {
  try {
    localStorage.setItem(BUDDY_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}
