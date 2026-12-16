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
import { ThemeShop } from './components/ThemeShop';
import { AdDebugPanel } from './components/AdDebugPanel';
import { HomeDashboard } from './components/HomeDashboard';
import { CHARACTERS } from './game/characters';
import { adDebug } from './ads/adDebug';
import { WORLD_THEMES } from './game/worldThemes';
import { MiniGameHost } from './minigames/MiniGameHost';
import { MiniGameId } from './minigames/types';

const INITIAL_GAME_SNAPSHOT: GameSnapshot = {
  phase: 'idle',
  level: 1,
  score: 0,
  highScore: 0,
  lives: 3,
  maxLives: 3,
  streak: 0,
  gridSize: 3,
  gridCols: 3,
  gridRows: 3,
  sequenceLength: 3,
  progressIndex: 0,
  replayCount: 0,
  maxReplaysPerLevel: 2,
  selectedTileIndex: 4,
  lastEventMessage: 'Press Start Game to watch the glowing sequence',
  lastLevelBonus: 0,
  nextGridSize: 3,
  nextGridCols: 3,
  nextGridRows: 3,
};

// Loading screen (index.html mein #boot-loader) ko fade-out karke hata deta hai
function hideBootLoader(): void {
  const el = document.getElementById('boot-loader');
  if (!el) return;
  el.classList.add('done');
  window.setTimeout(() => el.remove(), 500);
}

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
  const [gpuError, setGpuError] = useState(false);
  const [wallet, setWallet] = useState<WalletState>(() => walletStore.getState());
  const [shopOpen, setShopOpen] = useState(false);
  const [themesOpen, setThemesOpen] = useState(false);
  const [miniGame, setMiniGame] = useState<MiniGameId | null>(null);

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

    let cancelled = false;
    let engine: MemoryHopEngine | null = null;
    let unsubGame: () => void = () => {};
    let hideTimer = 0;

    // Thora ruk kar engine banate hain taake loading screen pehle screen par aa jaye
    const startTimer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        engine = new MemoryHopEngine(mount, {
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
      } catch (err) {
        console.error('3D engine failed to start', err);
        setGpuError(true);
        hideBootLoader();
        return;
      }

      engineRef.current = engine;
      // Engine der se bana hai, is liye selected character yahan lagate hain
      engine.setCharacter(walletStore.getState().selected);
      engine.setWorldTheme(walletStore.getState().selectedTheme, true);
      unsubGame = engine.subscribe((snap) => {
        setGame(snap);
      });

      // Game name kam az kam ~1.4 second screen par rahe
      const wait = Math.max(300, 1400 - performance.now());
      hideTimer = window.setTimeout(hideBootLoader, wait);
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      window.clearTimeout(hideTimer);
      unsubGame();
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keep the 3D character in sync with the selected one
  useEffect(() => {
    engineRef.current?.setCharacter(wallet.selected);
  }, [wallet.selected]);

  // Selected world theme ko 3D scene ke saath sync rakhein
  useEffect(() => {
    engineRef.current?.setWorldTheme(wallet.selectedTheme);
  }, [wallet.selectedTheme]);

  const themeAlert = WORLD_THEMES.some(
    (t) => !wallet.ownedThemes.includes(t.id) && wallet.coins >= t.price
  );

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMuted();
    setMuted(nextMuted);
  }, []);

  const [viewLabel, setViewLabel] = useState('Normal');
  const [homeOpen, setHomeOpen] = useState(true);
  const [adPanelOpen, setAdPanelOpen] = useState(false);
  const [adToast, setAdToast] = useState('');
  const titleTaps = useRef({ n: 0, t: 0 });
  useEffect(() => adDebug.subscribe(() => setAdToast(adDebug.getToast())), []);
  const handleTitleTap = useCallback(() => {
    const now = Date.now();
    const s = titleTaps.current;
    s.n = now - s.t < 1500 ? s.n + 1 : 1;
    s.t = now;
    if (s.n >= 7) {
      s.n = 0;
      setAdPanelOpen(true);
    }
  }, []);
  const handleResetCamera = useCallback(() => {
    const p = engineRef.current?.cycleCameraPreset();
    if (p) setViewLabel(p === 'top' ? 'Top' : p === 'low' ? 'Low' : 'Normal');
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

      {gpuError && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#080d1a] p-6 text-center">
          <div className="max-w-sm space-y-3 bg-[#0d152d] border border-white/15 rounded-2xl p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              3D graphics not supported
            </h2>
            <p className="text-sm text-slate-300">
              This phone or its WebView cannot run WebGL 2. Please update
              &quot;Android System WebView&quot; and Google Chrome from the Play
              Store, then open the game again.
            </p>
          </div>
        </div>
      )}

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
        viewLabel={viewLabel}
        onTitleTap={handleTitleTap}
        onOpenHome={() => setHomeOpen(true)}
        onStartGame={handleStartGame}
        onNextMission={handleNextMission}
        onReplaySequence={handleReplaySequence}
        onWatchAdContinue={handleWatchAdContinue}
        onOpenAdControls={() => setAdControlsOpen(true)}
        coins={wallet.coins}
        coinsEarned={wallet.lastEarned}
        onOpenShop={() => setShopOpen(true)}
        onOpenThemes={() => setThemesOpen(true)}
        themeAlert={themeAlert}
      />

      <HomeDashboard
        open={homeOpen && !gpuError}
        coins={wallet.coins}
        highScore={game.highScore}
        charactersOwned={wallet.owned.length}
        charactersTotal={CHARACTERS.length}
        muted={muted}
        canContinue={game.phase !== 'idle' && game.phase !== 'game_over'}
        onPlay={() => {
          if (game.phase === 'idle' || game.phase === 'game_over') handleStartGame();
          setHomeOpen(false);
        }}
        onOpenCharacters={() => setShopOpen(true)}
        onOpenWorlds={() => setThemesOpen(true)}
        onOpenGame={setMiniGame}
        onToggleMute={handleToggleMute}
      />

      <MiniGameHost gameId={miniGame} coins={wallet.coins} onClose={() => setMiniGame(null)} />

      <AdDebugPanel open={adPanelOpen} onClose={() => setAdPanelOpen(false)} />
      {adToast && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-4 py-2 rounded-xl bg-[#0a1022]/95 border border-white/20 text-sm text-white text-center">
          {adToast}
        </div>
      )}

      <CharacterShop
        open={shopOpen}
        wallet={wallet}
        onClose={() => setShopOpen(false)}
        onBuy={(id) => walletStore.buy(id)}
        onSelect={(id) => walletStore.select(id)}
      />

      <ThemeShop
        open={themesOpen}
        wallet={wallet}
        onClose={() => setThemesOpen(false)}
        onBuy={(id) => {
          if (walletStore.buyTheme(id)) setThemesOpen(false);
        }}
        onSelect={(id) => {
          if (walletStore.selectTheme(id)) setThemesOpen(false);
        }}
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
