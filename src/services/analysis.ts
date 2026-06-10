import type { House, Candidate } from '../types/index';

export interface HouseTally {
  house: House;
  candidates: Candidate[];
  winner: Candidate | null;
  totalVotes: number;
}

export function buildHouseTallies(houses: House[], candidates: Candidate[]): HouseTally[] {
  const tallies = houses.map((house) => {
    // Filter non-deleted candidates for this house
    const houseCandidates = candidates.filter(
      (c) => c.houseId === house.id && !c.isDeleted
    );

    // Sort by vote count descending
    houseCandidates.sort((a, b) => b.voteCount - a.voteCount);

    const totalVotes = houseCandidates.reduce((sum, c) => sum + c.voteCount, 0);

    let winner = null;
    if (houseCandidates.length > 0 && houseCandidates[0].voteCount > 0) {
      winner = houseCandidates[0];
    }

    return {
      house,
      candidates: houseCandidates,
      winner,
      totalVotes,
    };
  });

  // Sort alphabetically by house name
  tallies.sort((a, b) => a.house.name.localeCompare(b.house.name));

  return tallies;
}

export function getHouseWinner(houseId: string, candidates: Candidate[]): Candidate | null {
  const houseCandidates = candidates.filter(
    (c) => c.houseId === houseId && !c.isDeleted
  );
  
  if (houseCandidates.length === 0) return null;

  houseCandidates.sort((a, b) => b.voteCount - a.voteCount);

  if (houseCandidates[0].voteCount > 0) {
    return houseCandidates[0];
  }
  
  return null;
}
