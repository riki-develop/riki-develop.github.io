export const unitedId = 66;
const day = 86400000;
export const isFresh = (part, now) => {
  const time = Date.parse(part?.fetchedAt);
  return time <= now && now - time < day;
};

export function selectMatches(matches, now, limit = 5) {
  const finished = [];
  const upcoming = [];
  for (const match of matches) {
    const kickoff = Date.parse(match.utcDate);
    if (match.status === 'FINISHED' && kickoff <= now) finished.push(match);
    if (['TIMED', 'SCHEDULED'].includes(match.status) && kickoff > now) upcoming.push(match);
  }
  const byDate = (a, b) => Date.parse(a.utcDate) - Date.parse(b.utcDate);
  return {
    finished: finished.sort(byDate).reverse().slice(0, limit),
    upcoming: upcoming.sort(byDate).slice(0, limit),
  };
}
