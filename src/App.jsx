import React, { useState, useEffect } from 'react';
import WelcomeScreen from './components/WelcomeScreen';
import Room from './components/Room';
import { Radio, ShieldCheck, Heart } from 'lucide-react';

export default function App() {
  const [roomId, setRoomId] = useState('');
  const [username, setUsername] = useState('');
  const [inRoom, setInRoom] = useState(false);

  // Auto-detect if user loaded a room share URL (e.g. ?room=DRIVE-XYZ)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlRoomId = params.get('room');
    if (urlRoomId) {
      setRoomId(urlRoomId.toUpperCase());
    }
  }, []);

  const handleJoinRoom = (selectedRoomId, selectedName) => {
    setRoomId(selectedRoomId);
    setUsername(selectedName);
    setInRoom(true);
    
    // Update the browser URL without reloading so they can copy-paste the URL
    const newUrl = `${window.location.origin}${window.location.pathname}?room=${selectedRoomId}`;
    window.history.pushState({ path: newUrl }, '', newUrl);
  };

  const handleLeaveRoom = () => {
    setInRoom(false);
    setRoomId('');
    
    // Remove the room query parameter from the URL
    const cleanUrl = `${window.location.origin}${window.location.pathname}`;
    window.history.pushState({ path: cleanUrl }, '', cleanUrl);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between relative">
      {/* Moving Highway background Grid */}
      <div className="synthwave-grid" />

      {/* Modern Neon Navigation Header */}
      <header className="w-full glass-panel border-b border-white/10 rounded-none px-6 py-4 flex items-center justify-between z-10 shrink-0">
        <div className="flex items-center gap-2 cursor-pointer" onClick={handleLeaveRoom}>
          <div className="p-1.5 bg-neon-pink/15 border border-neon-pink/40 rounded-lg">
            <Radio className="w-5 h-5 text-neon-pink pulse-glowing" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-wider text-white m-0 flex items-center gap-1.5">
              LIVE <span className="text-neon-cyan text-shadow-cyan font-bold">DRIVE</span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-neon-green/10 border border-neon-green/30 rounded-full text-xs text-neon-green font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Anonymous Sync Active
          </div>
          
          <a 
            href="https://github.com/your-username/livedrive" 
            target="_blank" 
            rel="noopener noreferrer"
            className="p-2 rounded bg-white/5 border border-white/10 hover:border-neon-cyan hover:text-neon-cyan text-text-secondary transition-all flex items-center justify-center"
            title="Open Source Codebase"
          >
            <svg className="w-4 h-4 fill-current text-white hover:text-neon-cyan transition-colors" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
            </svg>
          </a>
        </div>
      </header>

      {/* Main Core View Area */}
      <main className="flex-1 flex flex-col w-full max-w-7xl mx-auto z-10 min-h-0">
        {inRoom ? (
          <Room 
            roomId={roomId} 
            username={username} 
            onLeave={handleLeaveRoom} 
          />
        ) : (
          <WelcomeScreen onJoinRoom={handleJoinRoom} />
        )}
      </main>

      {/* Footer Details */}
      <footer className="w-full py-4 text-center text-xs text-text-muted border-t border-white/5 bg-black/40 z-10 shrink-0">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5">
          <span>LIVE DRIVE is completely free & open source under MIT License. Built with</span>
          <Heart className="w-3.5 h-3.5 text-neon-pink fill-current pulse-glowing" />
          <span>no-database real-time MQTT synchronization. Designed for Wasmer Edge static servers.</span>
        </div>
      </footer>
    </div>
  );
}
