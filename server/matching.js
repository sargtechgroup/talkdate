import { MATRIX_DIMENSIONS, CANADIAN_CITY_COORDS } from './data.js';

export function estimateDistanceKm(locA = '', locB = '') {
  const keyA = String(locA).split(',')[0].trim().toLowerCase();
  const keyB = String(locB).split(',')[0].trim().toLowerCase();
  if (!keyA || !keyB) return null;
  if (keyA === keyB) return 5;
  const cA = CANADIAN_CITY_COORDS[keyA];
  const cB = CANADIAN_CITY_COORDS[keyB];
  if (!cA || !cB) return null;
  const R = 6371;
  const dLat = ((cB.lat - cA.lat) * Math.PI) / 180;
  const dLon = ((cB.lon - cA.lon) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((cA.lat * Math.PI) / 180) *
      Math.cos((cB.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function countWords(text = '') {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function getProvince(location = '') {
  const parts = location.split(',');
  return parts.length > 1 ? parts[1].trim().toUpperCase() : '';
}

function getCity(location = '') {
  return location.split(',')[0].trim().toLowerCase();
}

export function calculateMatchPotential(viewer, candidate) {
  // 1. Hobbies Overlap (30%) — neutral 50% baseline if either user hasn't picked hobbies yet
  const viewerHobbies = new Set(viewer.hobbies || []);
  const candHobbies = new Set(candidate.hobbies || []);
  const sharedHobbies = [...viewerHobbies].filter((h) => candHobbies.has(h));
  let hobbiesScore = 50;
  if (viewerHobbies.size > 0 && candHobbies.size > 0) {
    const unionSize = new Set([...viewerHobbies, ...candHobbies]).size || 1;
    const jaccard = sharedHobbies.length / unionSize;
    const bonus = Math.min(sharedHobbies.length * 0.08, 0.35);
    hobbiesScore = Math.min(100, Math.round((jaccard * 0.65 + bonus) * 100));
  }

  // 2. Personality Matrix Alignment (25%)
  const vMatrix = viewer.matrix || {};
  const cMatrix = candidate.matrix || {};
  let totalDiff = 0;
  let dims = 0;
  for (const dim of MATRIX_DIMENSIONS) {
    const a = Number(vMatrix[dim.key] ?? 5);
    const b = Number(cMatrix[dim.key] ?? 5);
    totalDiff += Math.abs(a - b);
    dims += 1;
  }
  const avgDiff = dims ? totalDiff / dims : 0; // 0 to 9
  const matrixScore = Math.max(25, Math.min(100, Math.round((1 - avgDiff / 9) * 100)));

  // 3. Lifestyle & Values Alignment (25%)
  const vLife = viewer.lifestyle || {};
  const cLife = candidate.lifestyle || {};
  const lifestyleKeys = [
    { key: 'relationshipGoal', weight: 30 },
    { key: 'loveLanguage', weight: 15 },
    { key: 'communicationStyle', weight: 15 },
    { key: 'kids', weight: 15 },
    { key: 'pets', weight: 10 },
    { key: 'smoking', weight: 8 },
    { key: 'drinking', weight: 7 }
  ];
  let lifeEarned = 0;
  let lifeTotal = 0;
  const lifestyleMatches = [];
  for (const item of lifestyleKeys) {
    lifeTotal += item.weight;
    if (vLife[item.key] && cLife[item.key]) {
      if (vLife[item.key] === cLife[item.key]) {
        lifeEarned += item.weight;
        lifestyleMatches.push(cLife[item.key]);
      } else {
        // partial credit for flexible options
        if (
          (item.key === 'kids' &&
            (vLife[item.key] === 'Open to Either' || cLife[item.key] === 'Open to Either')) ||
          (item.key === 'pets' &&
            (vLife[item.key] === 'Both Dogs & Cats' || cLife[item.key] === 'Both Dogs & Cats'))
        ) {
          lifeEarned += item.weight * 0.7;
        } else {
          lifeEarned += item.weight * 0.25;
        }
      }
    } else {
      lifeEarned += item.weight * 0.5;
    }
  }
  const lifestyleScore = Math.round((lifeEarned / (lifeTotal || 1)) * 100);

  // 4. Demographics, Values Deep-Dive & Preference Fit (20%)
  let demoScore = 40;
  const viewerLoc = viewer.travelCity || viewer.location;
  const sameCity = getCity(viewerLoc) === getCity(candidate.location) && getCity(viewerLoc) !== '';
  const sameProvince =
    getProvince(viewerLoc) === getProvince(candidate.location) && getProvince(viewerLoc) !== '';
  if (sameCity) demoScore += 30;
  else if (sameProvince) demoScore += 18;
  else demoScore += 8;

  // Values & Life Goals bonus (#36)
  const vVal = viewer.valuesCard || {};
  const cVal = candidate.valuesCard || {};
  let valuesBonus = 0;
  for (const k of ['spirituality', 'relocation', 'finances', 'pets']) {
    if (vVal[k] && cVal[k] && vVal[k] === cVal[k]) valuesBonus += 3;
  }
  demoScore += Math.min(12, valuesBonus);

  const vMin = Number(viewer.agePrefMin ?? 18);
  const vMax = Number(viewer.agePrefMax ?? 99);
  const cAge = Number(candidate.age ?? 28);
  if (cAge >= vMin && cAge <= vMax) {
    demoScore += 20;
  } else {
    const dist = Math.min(Math.abs(cAge - vMin), Math.abs(cAge - vMax));
    demoScore += Math.max(0, 15 - dist * 2);
  }

  const viewerWants = viewer.interestedInGenders || [];
  if (viewerWants.length === 0 || viewerWants.includes(candidate.gender)) {
    demoScore += 10;
  }
  const demographicsScore = Math.min(100, Math.round(demoScore));

  // Weighted Overall Match Potential (respects user's #13 Matrix Importance Weights if set)
  const w = viewer.matrixWeights || {};
  const wHob = Number(w.hobbies ?? 30);
  const wMat = Number(w.matrix ?? 25);
  const wLif = Number(w.lifestyle ?? 25);
  const wDem = Number(w.demographics ?? 20);
  const wSum = wHob + wMat + wLif + wDem || 100;

  const overall = Math.min(
    99,
    Math.max(
      32,
      Math.round(
        (hobbiesScore * wHob +
          matrixScore * wMat +
          lifestyleScore * wLif +
          demographicsScore * wDem) /
          wSum
      )
    )
  );

  // Human-readable highlights
  const highlights = [];
  if (sameCity) highlights.push(`Both in ${candidate.location}`);
  else if (sameProvince) highlights.push(`Same province (${getProvince(candidate.location)})`);
  if (sharedHobbies.length > 0) {
    highlights.push(
      `${sharedHobbies.length} shared ${sharedHobbies.length === 1 ? 'hobby' : 'hobbies'}: ${sharedHobbies
        .slice(0, 3)
        .join(', ')}`
    );
  }
  if (vLife.relationshipGoal && vLife.relationshipGoal === cLife.relationshipGoal) {
    highlights.push(`Aligned on ${cLife.relationshipGoal}`);
  }
  if (matrixScore >= 80) {
    highlights.push(`${matrixScore}% Personality Matrix sync`);
  }
  if (vLife.loveLanguage && vLife.loveLanguage === cLife.loveLanguage) {
    highlights.push(`Same love language (${cLife.loveLanguage})`);
  }

  let tier = 'Good Potential';
  if (overall >= 88) tier = 'Soulmate Signal';
  else if (overall >= 76) tier = 'High Chemistry';
  else if (overall >= 62) tier = 'Strong Potential';

  // #11 AI "Why You'd Click" 2-sentence personalized summary
  const hobbyPhrase =
    sharedHobbies.length > 0
      ? `bond naturally over ${sharedHobbies.slice(0, 2).join(' & ')}`
      : `bring complementary interests to the table`;
  const goalPhrase =
    vLife.relationshipGoal && vLife.relationshipGoal === cLife.relationshipGoal
      ? `both looking for ${cLife.relationshipGoal}`
      : `${matrixScore}% aligned in personality rhythm`;
  const aiSummary = `You and @${candidate.screenName || 'this match'} ${hobbyPhrase} while being ${goalPhrase}. ${
    sameCity
      ? `Being in ${candidate.location} makes turning a 5-minute video date into a real coffee date effortless.`
      : `Your ${overall}% Matrix score signals strong conversation chemistry worth exploring on a live video date.`
  }`;

  return {
    overall,
    tier,
    aiSummary,
    sharedHobbies,
    highlights: highlights.slice(0, 4),
    breakdown: {
      hobbies: hobbiesScore,
      matrix: matrixScore,
      lifestyle: lifestyleScore,
      demographics: demographicsScore
    }
  };
}
