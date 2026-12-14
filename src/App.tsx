import { useCallback, useEffect, useRef, useState } from 'react';
import { adMobManager, AdMobSnapshot } from './ads/AdMobManager';
import { soundEngine } from './audio/soundEngine';
import { AdControlsModal } from './components/AdControlsModal';
import { AdOverlay } from './components/AdOverlay';
import { GameHud } from './components/GameHud';
import { MemoryHopEngine } from './game/MemoryHopEngine';
import { GameSnapshot } from './game/types';
import { coinsForLevel } from './game/characters';
import { wallet as walletStore, WalletState } from './game/wallet';
import { CharacterShop } from './components/CharacterShop';

const INITIAL_GAME_SNAPSHOT: GameSnapshot = {
  phase: 'idle',
  level: 1,
  score: 0,
  highScore: 0,
  lives: 3,
  maxLives: 3,
  streak: 0,
  gridSize: 3,
  sequenceLength: 3,
  progressIndex: 0,
  replayCount: 0,
  maxReplaysPerLevel: 2,
  selectedTileIndex: 4,
  lastEventMessage: 'Press Start Game to watch the glowing sequence',
  lastLevelBonus: 0,
  nextGridSize: 3,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MemoryHopEngine | null>(null);

  const [game, setGame] = useState<GameSnapshot>(INITIAL_GAME_SNAPSHOT);
  const [adSnapshot, setAdSnapshot] = useState<AdMobSnapshot>(() =>
    adMobManager.getSnapshot()
  );
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());
  const [adControlsOpen, setAdControlsOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [wallet, setWallet] = useState<WalletState>(() => walletStore.getState());
  const [shopOpen, setShopOpen] = useState(false);

  useEffect(() => walletStore.subscribe(setWallet), []);

  useEffect(() => {
    const unsubAd = adMobManager.subscribe((snap) => {
      setAdSnapshot(snap);
    });
    return unsubAd;
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new MemoryHopEngine(mount, {
      onGameOver: () => {
        adMobManager.handleGameEvent('game_over');
      },
      onLevelClear: (snap) => {
        walletStore.addCoins(coinsForLevel(snap.level));
        adMobManager.handleGameEvent('level_clear');
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
    });

    engineRef.current = engine;
    const unsubGame = engine.subscribe((snap) => {
      setGame(snap);
    });

    return () => {
      unsubGame();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keep the 3D character in sync with the selected one
  useEffect(() => {
    engineRef.current?.setCharacter(wallet.selected);
  }, [wallet.selected]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMuted();
    setMuted(nextMuted);
  }, []);

  const handleResetCamera = useCallback(() => {
    engineRef.current?.resetCamera();
  }, []);

  const handleStartGame = useCallback(() => {
    adMobManager.resetRunCounters();
    engineRef.current?.startNewGame();
  }, []);

  const handleNextMission = useCallback(() => {
    engineRef.current?.startNextLevel();
  }, []);

  const handleReplaySequence = useCallback(() => {
    engineRef.current?.replaySequence();
  }, []);

  const handleWatchAdContinue = useCallback(() => {
    const rewardLives = adMobManager.getConfig().rewarded.rewardLives;
    adMobManager.requestRewardedAd('rewarded_continue', (rewardGranted) => {
      if (rewardGranted) {
        engineRef.current?.continueAfterRewardedAd(rewardLives);
      }
    });
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#080d1a]">
      {/* Isolated WebGL canvas mount container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Memory Hop 3D interactive arena"
      />

      {contextLost && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#080d1a]/95 p-6 text-center">
          <div className="max-w-sm space-y-3 bg-[#0d152d] border border-white/15 rounded-2xl p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              3D Graphics Context Paused
            </h2>
            <p className="text-sm text-slate-300">
              WebGL rendering was temporarily interrupted by your browser. Reload
              if the 3D scene does not resume automatically.
            </p>
          </div>
        </div>
      )}

      {/* Semantic HUD overlay */}
      <GameHud
        game={game}
        adSnapshot={adSnapshot}
        muted={muted}
        onToggleMute={handleToggleMute}
        onResetCamera={handleResetCamera}
        onStartGame={handleStartGame}
        onNextMission={handleNextMission}
        onReplaySequence={handleReplaySequence}
        onWatchAdContinue={handleWatchAdContinue}
        onOpenAdControls={() => setAdControlsOpen(true)}
        coins={wallet.coins}
        coinsEarned={wallet.lastEarned}
        onOpenShop={() => setShopOpen(true)}
      />

      <CharacterShop
        open={shopOpen}
        wallet={wallet}
        onClose={() => setShopOpen(false)}
        onBuy={(id) => walletStore.buy(id)}
        onSelect={(id) => walletStore.select(id)}
      />

      {/* Discreet AdMob Controls & Preview modal */}
      <AdControlsModal
        open={adControlsOpen}
        onClose={() => setAdControlsOpen(false)}
        adSnapshot={adSnapshot}
      />

      {/* Active Interstitial / Rewarded Ad presentation overlay */}
      <AdOverlay activeAd={adSnapshot.activeAd} />
    </main>
  );
}
