import { GameDefinition } from "./constants";

export interface GameState {
  gameNumber: number;
  playerIds: string[]; // IDs of selected players
  win: boolean | null; // null = not decided, true = win, false = lose
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}
