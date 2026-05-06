import React, { useState } from 'react';
import { Play, Sparkles, Navigation, Eye, Users, ShieldAlert, Cpu } from 'lucide-react';

const RANDOM_NICKNAMES = [
  'Midnight Cruiser', 'Neon Racer', 'Grid Runner', 'Plasma Driver', 
  'Synth Wave', 'Cyber Watcher', 'Turbo Streamer', 'Quantum Racer',
  'Vector Rider', 'Sunset Speedster', 'Pixel Pilot', 'Chrome Shadow'
];

export default function WelcomeScreen({ onJoinRoom }) {
  const [username, setUsername] = useState('');
  const [roomId, setRoomId] = useState('');
  const [error, setError] = useState('');

  // Generates a brilliant random anonymous driver name
  const handleRandomizeName = () => {
    const randomName = RANDOM_NICKNAMES[Math.floor(Math.random() * RANDOM_NICKNAMES.length)] + ' #' + Math.floor(100 + Math.random() * 900);
    setUsername(randomName);
  };

  const handleSubmit = (e, customRoomId = null) => {
    e.preventDefault();
    const finalRoomId = customRoomId || roomId.trim().toUpperCase();
    const finalName = username.trim() || 'Anonymous Driver';

    if (!finalRoomId) {
      setError('Please provide a Room ID or launch a new room.');
      return;
    }

    onJoinRoom(finalRoomId, finalName);
  };

  // Launch a new session by generating a unique room ID (e.g. DRIVE-48F9A)
  const handleIgniteNewRoom = (e) => {
    const generatedRoom = 'DRIVE-' + Math.random().toString(36).substring(2, 7).toUpperCase();
    handleSubmit(e, generatedRoom);
  };

  return (
    <div className="flex-1 flex flex-col justify-center items-center px-4 py-12 relative animate-slide-up">
      {/* Decorative center glowing light */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-neon-cyan/5 rounded-full blur-[120px] pointer-events-none -z-10" />
      
      {/* Brand Header */}
      <div className="text-center mb-10 max-w-lg">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-neon-cyan/10 border border-neon-cyan/30 rounded-full mb-4 animate-bounce">
          <Cpu className="w-4 h-4 text-neon-cyan" />
          <span className="text-xs font-bold text-neon-cyan tracking-widest uppercase">Zero-Backend Synced Player</span>
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-white mb-2 leading-none">
          LIVE <span className="text-neon-cyan text-shadow-cyan">DRIVE</span>
        </h1>
        <p className="text-lg text-text-secondary">
          Ignite anonymous synchronized watch rooms. No registration, no logs, absolute stream-sharing freedom.
        </p>
      </div>

      {/* Main Control Panel Card */}
      <div className="glass-panel w-full max-w-md p-8 border-neon-cyan relative">
        <div className="absolute -top-3 left-6 px-3 py-0.5 bg-black border border-neon-cyan rounded text-xs text-neon-cyan font-mono tracking-widest">
          SYSTEM_ACCESS
        </div>

        <form onSubmit={(e) => handleSubmit(e)} className="flex flex-col gap-6">
          {/* Nickname Selector */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-mono uppercase tracking-wider text-text-secondary flex justify-between items-center">
              <span>Co-Pilot Name (Anonymous)</span>
              <button 
                type="button"
                onClick={handleRandomizeName}
                className="text-neon-cyan hover:text-neon-pink flex items-center gap-1 transition-colors normal-case font-sans"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Randomize
              </button>
            </label>
            <input 
              type="text" 
              placeholder="e.g. Neon Horizon" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input-neon text-base"
              maxLength={22}
            />
          </div>

          <hr className="border-white/5" />

          {/* Room joining inputs */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-mono uppercase tracking-wider text-text-secondary">
                Enter Room ID to Join
              </label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="e.g. DRIVE-4X8A" 
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="input-neon font-mono flex-1 uppercase"
                />
                <button 
                  type="submit" 
                  className="btn-neon"
                >
                  <Navigation className="w-4 h-4" />
                  Join
                </button>
              </div>
            </div>

            {error && <p className="text-xs text-neon-pink font-semibold">{error}</p>}

            <div className="flex items-center gap-3 py-2 text-text-muted">
              <div className="h-px bg-white/5 flex-1" />
              <span className="text-xs font-mono uppercase">or launch a fresh ride</span>
              <div className="h-px bg-white/5 flex-1" />
            </div>

            <button 
              type="button" 
              onClick={handleIgniteNewRoom}
              className="btn-neon btn-neon-pink w-full py-3 justify-center text-lg"
            >
              <Play className="w-5 h-5 fill-current" />
              IGNITE NEW ROOM
            </button>
          </div>
        </form>
      </div>

      {/* Feature Badges Dashboard Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full mt-12">
        <div className="glass-panel p-5 flex gap-4 items-start border-white/10 hover:border-neon-cyan">
          <Eye className="w-8 h-8 text-neon-cyan shrink-0" />
          <div className="flex flex-col gap-1">
            <h3 className="text-base font-bold text-white">Full Anonymity</h3>
            <p className="text-xs text-text-secondary">No emails, no profiles, and no databases. Custom user tags let you drive under any nickname safely.</p>
          </div>
        </div>

        <div className="glass-panel p-5 flex gap-4 items-start border-white/10 hover:border-neon-pink">
          <Users className="w-8 h-8 text-neon-pink shrink-0" />
          <div className="flex flex-col gap-1">
            <h3 className="text-base font-bold text-white">Universal Format Sync</h3>
            <p className="text-xs text-text-secondary">Play direct URL feeds, adaptive `.m3u8` / HLS streams, YouTube links, and private peer-to-peer files.</p>
          </div>
        </div>

        <div className="glass-panel p-5 flex gap-4 items-start border-white/10 hover:border-neon-green">
          <ShieldAlert className="w-8 h-8 text-neon-green shrink-0" />
          <div className="flex flex-col gap-1">
            <h3 className="text-base font-bold text-white">Unrestricted Playback</h3>
            <p className="text-xs text-text-secondary">Load raw video endpoints from cloud providers, files, Google Drive, or alternative stream directories.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
