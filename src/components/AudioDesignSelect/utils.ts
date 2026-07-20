import { VOICE_DESIGN_OPTIONS } from './data';
import type { SelectOption } from '../common/Select/types';

export function isLanguageChinese(language: string): boolean {
  return language.toLowerCase().startsWith('zh');
}

export function getLocalizedOptions(language: string): SelectOption[] {
  const isChinese = isLanguageChinese(language);
  return VOICE_DESIGN_OPTIONS.map(opt => ({
    value: isChinese ? (opt.chineseValue || opt.value) : opt.value,
    label: isChinese ? (opt.chineseLabel || opt.label) : opt.label,
    group: opt.category,
  }));
}

export function parseSelectedValues(value: string, language: string): string[] {
  if (!value) return [];
  const isChinese = isLanguageChinese(language);
  const parts = value.split(',').map(s => s.trim().toLowerCase());

  const matchedValues: string[] = [];
  parts.forEach(part => {
    const match = VOICE_DESIGN_OPTIONS.find(opt =>
      opt.value.toLowerCase() === part || opt.chineseValue?.toLowerCase() === part
    );
    if (match) {
      matchedValues.push(isChinese ? (match.chineseValue || match.value) : match.value);
    }
  });
  return matchedValues;
}

export function resolveCategoryExclusivity(newValues: string[], currentValues: string[]): string[] {
  const addedValues = newValues.filter(v => !currentValues.includes(v));
  const addedCategories = addedValues.map(v =>
    VOICE_DESIGN_OPTIONS.find(opt => opt.value === v || opt.chineseValue === v)?.category
  );

  if (addedCategories.length === 0) {
    return newValues;
  }

  return newValues.filter(val => {
    if (addedValues.includes(val)) return true; // keep the newly added ones

    const opt = VOICE_DESIGN_OPTIONS.find(o => o.value === val || o.chineseValue === val);
    if (opt && addedCategories.includes(opt.category)) {
      return false; // remove old ones in the same category
    }
    return true;
  });
}
