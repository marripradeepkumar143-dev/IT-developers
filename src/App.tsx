import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, RefreshCw } from 'lucide-react';

// --- Constants & Types ---
const GRID_SIZE = 20;
const CELL_SIZE = 20; // in pixels, for rendering if using canvas, but we can use grid
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 }; // moving up

type Point = { x: number; y: number };

const TRACKS = [
  {
    id: 1,
    title: 'Neon Drift (AI Generated)',
    artist: 'Cyber Synth',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  },
  {
    id: 2,
    title: 'Digital Horizon (AI Generated)',
    artist: 'Neural Network',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  },
  {
    id: 3,
    title: 'Quantum Groove (AI Generated)',
    artist: 'Algo Beats',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  },
];

export default function App() {
  // --- Snake Game State ---
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isGamePaused, setIsGamePaused] = useState(false);
  const [highScore, setHighScore] = useState(0);

  // --- Music Player State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- Refs for Game Loop ---
  const directionRef = useRef(direction);
  const snakeRef = useRef(snake);
  const foodRef = useRef(food);
  const gameOverRef = useRef(gameOver);
  const isGamePausedRef = useRef(isGamePaused);

  // Sync refs
  useEffect(() => { directionRef.current = direction; }, [direction]);
  useEffect(() => { snakeRef.current = snake; }, [snake]);
  useEffect(() => { foodRef.current = food; }, [food]);
  useEffect(() => { gameOverRef.current = gameOver; }, [gameOver]);
  useEffect(() => { isGamePausedRef.current = isGamePaused; }, [isGamePaused]);

  // --- Game Logic ---
  const generateFood = useCallback((): Point => {
    let newFood: Point;
    let isOccupied = true;
    while (isOccupied) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      isOccupied = snakeRef.current.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    }
    return newFood!;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setIsGamePaused(false);
    setFood(generateFood());
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ') {
        if (gameOver) resetGame();
        else setIsGamePaused(prev => !prev);
        return;
      }

      const currentDir = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (currentDir.y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (currentDir.y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (currentDir.x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (currentDir.x !== -1) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver]);

  useEffect(() => {
    const moveSnake = () => {
      if (gameOverRef.current || isGamePausedRef.current) return;

      const currentSnake = [...snakeRef.current];
      const head = { ...currentSnake[0] };
      const dir = directionRef.current;

      head.x += dir.x;
      head.y += dir.y;

      // Check wall collision
      if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        setGameOver(true);
        return;
      }

      // Check self collision
      if (currentSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
        setGameOver(true);
        return;
      }

      currentSnake.unshift(head);

      // Check food collision
      if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
        setScore(s => {
          const newScore = s + 10;
          if (newScore > highScore) setHighScore(newScore);
          return newScore;
        });
        setFood(generateFood());
      } else {
        currentSnake.pop();
      }

      setSnake(currentSnake);
    };

    const gameLoop = setInterval(moveSnake, 80);
    return () => clearInterval(gameLoop);
  }, [generateFood, highScore]);

  // --- Music Player Logic ---
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(e => console.error("Audio play failed:", e));
    } else if (!isPlaying && audioRef.current) {
      audioRef.current.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleAudioEnded = () => {
    nextTrack();
  };

  const currentTrack = TRACKS[currentTrackIndex];

  return (
    <div className="min-h-screen bg-black text-[#0ff] font-digital flex flex-col items-center justify-center p-4 uppercase overflow-hidden selection:bg-[#f0f] selection:text-black">
      <div className="bg-noise"></div>
      <div className="scanlines"></div>

      <div className="z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-3 gap-6 screen-tear">
        {/* Left Column */}
        <div className="flex flex-col gap-6">
          <div className="border-4 border-[#f0f] p-4 bg-black relative shadow-[8px_8px_0px_#0ff]">
            <div className="absolute top-0 left-0 w-full h-1 bg-[#f0f] animate-pulse"></div>
            <h1 className="text-6xl md:text-7xl font-glitch tracking-widest text-[#0ff] animate-glitch leading-none">
              SYS.SNAKE
            </h1>
            <p className="text-[#f0f] text-xl mt-2 animate-pulse">{`>> AUDIO_VISUAL_OVERRIDE`}</p>
          </div>

          <div className="border-4 border-[#0ff] p-4 bg-black shadow-[8px_8px_0px_#f0f]">
            <h2 className="text-[#f0f] text-2xl border-b-4 border-[#0ff] mb-4 pb-2 font-bold">DATASTREAM_METRICS</h2>
            <div className="space-y-4">
              <div>
                <div className="text-white text-lg">CYCLES_SURVIVED</div>
                <div className="text-6xl text-[#0ff] animate-pulse">
                  {score.toString().padStart(4, '0')}
                </div>
              </div>
              <div>
                <div className="text-white text-lg">MAX_CYCLES</div>
                <div className="text-4xl text-[#f0f]">
                  {highScore.toString().padStart(4, '0')}
                </div>
              </div>
            </div>
          </div>

          <div className="border-4 border-[#f0f] p-4 bg-black shadow-[8px_8px_0px_#0ff]">
            <h2 className="text-[#0ff] text-2xl border-b-4 border-[#f0f] mb-4 pb-2 font-bold">INPUT_VECTORS</h2>
            <ul className="text-xl text-white space-y-2">
              <li className="flex justify-between"><span>VECTOR_SHIFT</span> <span className="text-[#f0f]">W,A,S,D</span></li>
              <li className="flex justify-between"><span>HALT_EXEC</span> <span className="text-[#0ff]">SPACE</span></li>
            </ul>
          </div>
        </div>

        {/* Center Column: Game Board */}
        <div className="lg:col-span-2 flex flex-col items-center justify-center relative">
          <div
            className="relative bg-black border-4 border-[#0ff] overflow-hidden shadow-[12px_12px_0px_#f0f]"
            style={{
              width: GRID_SIZE * CELL_SIZE,
              height: GRID_SIZE * CELL_SIZE,
            }}
          >
            {/* Grid Background */}
            <div
              className="absolute inset-0 opacity-40"
              style={{
                backgroundImage: `linear-gradient(to right, #f0f 2px, transparent 2px), linear-gradient(to bottom, #f0f 2px, transparent 2px)`,
                backgroundSize: `${CELL_SIZE}px ${CELL_SIZE}px`
              }}
            />

            {/* Food */}
            <div
              className="absolute bg-[#f0f] animate-glitch"
              style={{
                width: CELL_SIZE,
                height: CELL_SIZE,
                left: food.x * CELL_SIZE,
                top: food.y * CELL_SIZE,
              }}
            />

            {/* Snake */}
            {snake.map((segment, index) => {
              const isHead = index === 0;
              return (
                <div
                  key={`${segment.x}-${segment.y}-${index}`}
                  className={`absolute ${isHead ? 'bg-white z-10' : 'bg-[#0ff]'}`}
                  style={{
                    width: CELL_SIZE,
                    height: CELL_SIZE,
                    left: segment.x * CELL_SIZE,
                    top: segment.y * CELL_SIZE,
                    opacity: isHead ? 1 : Math.max(0.4, 1 - (index / snake.length)),
                  }}
                />
              );
            })}

            {/* Overlays */}
            {gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 border-4 border-[#f0f]">
                <div className="text-[#f0f] text-6xl md:text-7xl font-glitch mb-2 animate-glitch text-center leading-none">FATAL<br/>EXCEPTION</div>
                <div className="text-[#0ff] text-4xl mb-8">ERR_CODE: {score}</div>
                <button
                  onClick={resetGame}
                  className="px-8 py-4 bg-[#f0f] text-black hover:bg-[#0ff] transition-colors font-bold text-3xl uppercase border-4 border-black hover:border-white"
                >
                  [ REINITIALIZE ]
                </button>
              </div>
            )}

            {isGamePaused && !gameOver && (
              <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-20">
                <div className="text-[#0ff] text-7xl font-glitch animate-glitch">
                  SUSPENDED
                </div>
              </div>
            )}
          </div>

          {/* Music Player */}
          <div className="w-full mt-8 border-4 border-[#0ff] bg-black p-5 relative overflow-hidden shadow-[8px_8px_0px_#f0f]">
            <audio
              ref={audioRef}
              src={currentTrack.url}
              onEnded={handleAudioEnded}
              preload="auto"
            />

            <div className="flex items-center justify-between mb-4 border-b-4 border-[#f0f] pb-3">
              <div className="overflow-hidden">
                <h3 className="text-[#f0f] text-3xl font-bold truncate animate-pulse">{currentTrack.title}</h3>
                <p className="text-white text-xl truncate">SRC: {currentTrack.artist}</p>
              </div>
              {isPlaying && (
                <div className="flex gap-2 items-end h-8">
                  <div className="w-3 bg-[#0ff] animate-[bounce_0.5s_infinite]"></div>
                  <div className="w-3 bg-[#f0f] animate-[bounce_0.7s_infinite]"></div>
                  <div className="w-3 bg-[#0ff] animate-[bounce_0.6s_infinite]"></div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-6">
                <button
                  onClick={prevTrack}
                  className="text-white hover:text-[#f0f] transition-colors"
                >
                  <SkipBack size={32} />
                </button>
                <button
                  onClick={togglePlay}
                  className="text-black bg-[#0ff] p-3 hover:bg-[#f0f] transition-colors border-2 border-transparent hover:border-white"
                >
                  {isPlaying ? <Pause size={32} /> : <Play size={32} />}
                </button>
                <button
                  onClick={nextTrack}
                  className="text-white hover:text-[#0ff] transition-colors"
                >
                  <SkipForward size={32} />
                </button>
              </div>

              <div className="flex items-center gap-3 flex-1 max-w-[200px]">
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="text-[#f0f] hover:text-white transition-colors"
                >
                  {isMuted || volume === 0 ? <VolumeX size={28} /> : <Volume2 size={28} />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    setVolume(parseFloat(e.target.value));
                    if (isMuted) setIsMuted(false);
                  }}
                  className="w-full h-3 bg-black border-2 border-[#0ff] appearance-none cursor-pointer accent-[#f0f]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
