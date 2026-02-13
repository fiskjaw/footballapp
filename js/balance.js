export function balanceTeams(squad) {
  // 1. Separate Goalkeepers from Field Players
  const goalkeepers = squad.filter(p => p.pos === 'GK').sort((a, b) => b.ovr - a.ovr);
  const fieldPlayers = squad.filter(p => p.pos !== 'GK').sort((a, b) => b.ovr - a.ovr);

  const teamA = [];
  const teamB = [];

  // Helper to get total OVR of a team
  const sumOVR = (team) => team.reduce((sum, p) => sum + p.ovr, 0);

  // 2. Distribute Goalkeepers first (1 per team ideally)
  goalkeepers.forEach(gk => {
    if (teamA.length <= teamB.length) teamA.push(gk);
    else teamB.push(gk);
  });

  // 3. Greedy Balance for Field Players
  // Always add the next best player to the team with the LOWER total OVR
  fieldPlayers.forEach(p => {
    if (teamA.length === 5) {
      teamB.push(p); // A is full
    } else if (teamB.length === 5) {
      teamA.push(p); // B is full
    } else {
      // Add to weaker team
      if (sumOVR(teamA) <= sumOVR(teamB)) {
        teamA.push(p);
      } else {
        teamB.push(p);
      }
    }
  });

  return { teamA, teamB };
}