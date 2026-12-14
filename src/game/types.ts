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
  gridSize: number; // 3 for 3x3, 4 for 4x4
  sequenceLength: number;
  progressIndex: number; // how many tiles player has matched in current level
  replayCount: number; // how many 'Watch Again' replays used this level
  maxReplaysPerLevel: number;
  selectedTileIndex: number; // keyboard cursor tile index
  lastEventMessage: string;
  lastLevelBonus: number;
  nextGridSize: number;
}
