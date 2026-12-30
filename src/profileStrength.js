import { countWords } from './api.js';

export function computeProfileStrength(user = {}) {
  const checks = [
    { key: 'photos', label: 'Add at least 2 photos', weight: 20, done: (user.photos || []).length >= 2 },
    { key: 'bio', label: 'Complete 500-word story', weight: 25, done: countWords(user.bio || '') >= 500 },
    { key: 'hobbies', label: 'Pick 3+ hobbies', weight: 15, done: (user.hobbies || []).length >= 3 },
    { key: 'selfie', label: 'Verify with a live selfie', weight: 20, done: Boolean(user.selfieVerified) },
    { key: 'voice', label: 'Record 15s Voice Intro', weight: 20, done: Boolean(user.voiceIntroUrl) }
  ];
  const score = checks.reduce((acc, c) => acc + (c.done ? c.weight : 0), 0);
  const completedItems = checks.filter((c) => c.done);
  const missingItems = checks.filter((c) => !c.done);
  return { score, checks, completedItems, missingItems };
}
