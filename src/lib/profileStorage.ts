export interface StoredHealthProfile {
  name: string;
  age: string;
  height: string;
  weight: string;
  goals: string;
}

export interface StoredPreferences {
  dailyCheckinReminder: boolean;
  hydrationReminder: boolean;
  exerciseReminder: boolean;
  reducedMotionPreference: boolean;
}

export interface ProfileValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof StoredHealthProfile, string>>;
}

export const HEALTH_PROFILE_STORAGE_KEY = 'health_profile';
export const HEALTH_PREFERENCES_STORAGE_KEY = 'health_preferences';

export const PROFILE_NUMERIC_LIMITS = {
  age: { min: 1, max: 120 },
  height: { min: 100, max: 250 },
  weight: { min: 30, max: 300 },
} as const;

export const EMPTY_PROFILE: StoredHealthProfile = {
  name: '',
  age: '',
  height: '',
  weight: '',
  goals: '',
};

export const DEFAULT_PREFERENCES: StoredPreferences = {
  dailyCheckinReminder: false,
  hydrationReminder: false,
  exerciseReminder: false,
  reducedMotionPreference: false,
};

const toBoundedString = (value: unknown, maxLen: number): string => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value).slice(0, maxLen);
  }
  if (typeof value === 'string') {
    return value.slice(0, maxLen);
  }
  return '';
};

export function validateStoredHealthProfile(profile: StoredHealthProfile): ProfileValidationResult {
  const errors: Partial<Record<keyof StoredHealthProfile, string>> = {};

  if (profile.age.trim() !== '') {
    const age = Number(profile.age);
    if (
      !Number.isFinite(age) ||
      !Number.isInteger(age) ||
      age < PROFILE_NUMERIC_LIMITS.age.min ||
      age > PROFILE_NUMERIC_LIMITS.age.max
    ) {
      errors.age = `年龄须为 ${PROFILE_NUMERIC_LIMITS.age.min}-${PROFILE_NUMERIC_LIMITS.age.max} 之间的整数。`;
    }
  }

  if (profile.height.trim() !== '') {
    const height = Number(profile.height);
    if (
      !Number.isFinite(height) ||
      height < PROFILE_NUMERIC_LIMITS.height.min ||
      height > PROFILE_NUMERIC_LIMITS.height.max
    ) {
      errors.height = `身高须在 ${PROFILE_NUMERIC_LIMITS.height.min}-${PROFILE_NUMERIC_LIMITS.height.max} cm 之间，且不能为负数。`;
    }
  }

  if (profile.weight.trim() !== '') {
    const weight = Number(profile.weight);
    if (
      !Number.isFinite(weight) ||
      weight < PROFILE_NUMERIC_LIMITS.weight.min ||
      weight > PROFILE_NUMERIC_LIMITS.weight.max
    ) {
      errors.weight = `体重须在 ${PROFILE_NUMERIC_LIMITS.weight.min}-${PROFILE_NUMERIC_LIMITS.weight.max} kg 之间，且不能为负数。`;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function loadStoredHealthProfile(): {
  profile: StoredHealthProfile;
  corrupted: boolean;
} {
  try {
    const raw = localStorage.getItem(HEALTH_PROFILE_STORAGE_KEY);
    if (!raw) {
      return { profile: { ...EMPTY_PROFILE }, corrupted: false };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { profile: { ...EMPTY_PROFILE }, corrupted: true };
    }
    const record = parsed as Record<string, unknown>;
    const candidate: StoredHealthProfile = {
      name: toBoundedString(record.name, 50),
      age: toBoundedString(record.age, 10),
      height: toBoundedString(record.height, 10),
      weight: toBoundedString(record.weight, 10),
      goals: toBoundedString(record.goals, 300),
    };
    const check = validateStoredHealthProfile(candidate);
    if (!check.valid) {
      // Sanitize invalid numeric fields while preserving safe text
      return {
        profile: {
          name: candidate.name,
          age: check.errors.age ? '' : candidate.age,
          height: check.errors.height ? '' : candidate.height,
          weight: check.errors.weight ? '' : candidate.weight,
          goals: candidate.goals,
        },
        corrupted: true,
      };
    }
    return { profile: candidate, corrupted: false };
  } catch {
    return { profile: { ...EMPTY_PROFILE }, corrupted: true };
  }
}

export function saveStoredHealthProfile(profile: StoredHealthProfile): boolean {
  try {
    localStorage.setItem(HEALTH_PROFILE_STORAGE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

export function getProfileCompleteness(
  profile: StoredHealthProfile,
): 'empty' | 'partial' | 'complete' {
  const fields = [profile.age, profile.height, profile.weight, profile.goals];
  const filled = fields.filter(value => value.trim().length > 0).length;
  if (filled === 0) return 'empty';
  if (filled < 3) return 'partial';
  return 'complete';
}

export function loadStoredPreferences(): StoredPreferences {
  try {
    const raw = localStorage.getItem(HEALTH_PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...DEFAULT_PREFERENCES };
    }
    const record = parsed as Record<string, unknown>;
    return {
      dailyCheckinReminder: Boolean(record.dailyCheckinReminder),
      hydrationReminder: Boolean(record.hydrationReminder),
      exerciseReminder: Boolean(record.exerciseReminder),
      reducedMotionPreference: Boolean(record.reducedMotionPreference),
    };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function saveStoredPreferences(preferences: StoredPreferences): boolean {
  try {
    localStorage.setItem(HEALTH_PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}
