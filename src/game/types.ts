export type GamePhase =
  | 'idle'
  | 'watching'
  | 'playing'
  | 'level_clear'
  | 'mistake'
  | 'game_over';

export interface GameSnapshot {
  phase: GamePhase;
  level: number;
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  streak: number;
  gridSize: number; // columns (kept for compatibility)
  gridCols: number;
  gridRows: number;
  sequenceLength: number;
  progressIndex: number; // how many tiles player has matched in current level
  replayCount: number; // how many 'Watch Again' replays used this level
  maxReplaysPerLevel: number;
  selectedTileIndex: number; // keyboard cursor tile index
  lastEventMessage: string;
  lastLevelBonus: number;
  nextGridSize: number;
  nextGridCols: number;
  nextGridRows: number;
}
