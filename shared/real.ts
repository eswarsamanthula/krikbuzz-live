export type Stage = "Live" | "Upcoming" | "Completed";
export type RealGame = {
  id: string;
  teams: string[];
  date: string;
  stage: Stage;
  competition?: string;
  venue?: string;
  result?: string;
  scores?: string[];
  innings?: { team: string; runs: number; wickets: number; overs: string }[];
};
export type Feed = {
  source: "Cricsheet" | "CricketData";
  updated: number | null;
  message?: string;
  games: RealGame[];
};
