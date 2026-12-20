export function confidenceTier(value) {
  if (!Number.isFinite(value) || value < .5 || value > 1) return 'low';
  return value < .72 ? 'medium' : 'high';
}

export function urgencyFor(kind, relevant, tier, duplicate) {
  if (!relevant || tier === 'low') return 'irrelevant';
  if (duplicate || tier === 'medium') return 'informational';
  if (kind === 'emergency') return 'emergency';
  if (['platform','boarding','cancel'].includes(kind)) return 'critical';
  if (['delay','departure','keyword'].includes(kind)) return 'important';
  return 'irrelevant';
}
