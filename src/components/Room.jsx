import React, { useState, useEffect, useRef } from 'react';
import { useRoomSync } from '../hooks/useRoomSync';
import CustomVideoPlayer from './CustomVideoPlayer';
import { 
  Users, 
  Send, 
  Copy, 
  Check, 
  Tv, 
  HelpCircle, 
  ChevronDown, 
  ChevronUp, 
  Lock, 
  Unlock, 
  ArrowLeft,
  Flame,
  Laugh,
  Heart,
  AlertCircle,
  FolderOpen
} from 'lucide-react';

export default function Room({ roomId, username, onLeave }) {
  const {
    connected,
    users,
    myUserId,
    myColor,
    messages,
    reactions,
    currentVideo,
    isLocked,
    hostId,
    playerSyncCommand,
    clearPlayerCommand,
    sendPlay,
    sendPause,
    sendSeek,
    sendSourceChange,
    sendHostLock,
    sendChat,
    sendReaction,
    cleanReaction
  } = useRoomSync(roomId, username);

  const [inputUrl, setInputUrl] = useState('');
  const [inputTitle, setInputTitle] = useState('');
  const [inputVideoType, setInputVideoType] = useState('url');
  const [chatInput, setChatInput] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  const chatEndRef = useRef(null);
  const isHost = !hostId || hostId === myUserId;
  const hostName = users.find((u) => u.id === hostId)?.name || 'Host';

  // Copy join link to clipboard
  const handleCopyLink = () => {
    const link = `${window.location.origin}${window.location.pathname}?room=${roomId}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Auto-scroll chat to bottom on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Clean reactions after their floating animation completes (approx 1.2s)
  useEffect(() => {
    if (reactions.length === 0) return;
    const oldestReaction = reactions[0];
    const timeout = setTimeout(() => {
      cleanReaction(oldestReaction.id);
    }, 1200);
    return () => clearTimeout(timeout);
  }, [reactions, cleanReaction]);

  // Handle URL updating & sync
  const handleDriveVideo = (e) => {
    e.preventDefault();
    if (!inputUrl.trim() && inputVideoType !== 'file') return;

    let title = inputTitle.trim();
    if (!title) {
      title = inputVideoType === 'file' ? 'Local Video File' : inputUrl.split('/').pop().split('?')[0] || 'Direct Stream';
    }

    sendSourceChange(inputUrl.trim(), title, inputVideoType);
    setInputUrl('');
    setInputTitle('');
  };

  // Special listener for local file selection metadata synchronization
  const handleLocalFileSyncMetadata = (fileName) => {
    sendSourceChange('', fileName, 'file');
  };

  // Render floating emoji bursts
  const renderFloatingReactions = () => {
    return reactions.map((r) => (
      <span
        key={r.id}
        className="emoji-burst"
        style={{
          left: `${r.x}%`,
          top: '70%',
          '--dx': `${r.dx}px`,
          '--dr': `${r.dr}deg`,
        }}
      >
        {r.emoji}
      </span>
    ));
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] p-4 gap-4 overflow-hidden relative">
      
      {/* Floating Reaction Render Area on top of screen */}
      <div className="absolute inset-0 pointer-events-none z-40 overflow-hidden">
        {renderFloatingReactions()}
      </div>

      {/* LEFT SECTION: Player + Control deck */}
      <div className="flex-1 flex flex-col gap-4 overflow-y-auto pr-0 md:pr-2">
        {/* Navigation & Header Status Deck */}
        <div className="flex flex-wrap items-center justify-between gap-4 glass-panel p-4 border-white/10">
          <div className="flex items-center gap-3">
            <button 
              onClick={onLeave}
              className="p-2 rounded bg-white/5 hover:bg-neon-pink/10 hover:text-neon-pink text-text-secondary transition-all"
              title="Leave Room"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Room: <span className="text-neon-cyan font-mono">{roomId}</span>
              </h2>
              <p className="text-xs text-text-secondary flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${connected ? 'bg-neon-green pulse-glowing' : 'bg-red-500'}`} />
                {connected ? 'Real-Time Sync Online' : 'Connecting to Sync Network...'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Host lock controllers */}
            {isHost ? (
              <button
                onClick={() => sendHostLock(!isLocked)}
                className={`btn-neon ${isLocked ? 'btn-neon-pink' : ''} text-xs py-1.5 px-3`}
                title={isLocked ? 'Unlock player controls for everyone' : 'Lock controls so only you can play/seek'}
              >
                {isLocked ? (
                  <>
                    <Lock className="w-3.5 h-3.5 text-white" />
                    <span>Controls Locked</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-white" />
                    <span>Controls Open</span>
                  </>
                )}
              </button>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs text-text-secondary">
                {isLocked ? (
                  <>
                    <Lock className="w-3.5 h-3.5 text-neon-pink" />
                    <span>Locked by Host</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-neon-green" />
                    <span>Collaborative Sync</span>
                  </>
                )}
              </div>
            )}

            {/* Share button */}
            <button 
              onClick={handleCopyLink}
              className="btn-neon text-xs py-1.5 px-3 flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-neon-green" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Link' : 'Share Room'}</span>
            </button>
          </div>
        </div>

        {/* Video Player Box */}
        <div className="relative">
          <CustomVideoPlayer 
            video={currentVideo}
            isLocked={isLocked}
            hostId={hostId}
            myUserId={myUserId}
            syncCommand={playerSyncCommand}
            clearCommand={clearPlayerCommand}
            onPlay={sendPlay}
            onPause={sendPause}
            onSeek={sendSeek}
            onLocalFileSelected={handleLocalFileSyncMetadata}
            hostName={hostName}
          />
        </div>

        {/* Video Title Display */}
        <div className="glass-panel p-4 border-white/10">
          <p className="text-xs font-mono uppercase tracking-widest text-neon-cyan">NOW DRIVING</p>
          <h3 className="text-lg font-bold text-white mt-1">
            {currentVideo.title || 'Untitled Stream'}
          </h3>
          <p className="text-xs text-text-secondary truncate mt-0.5">
            {currentVideo.type === 'file' ? 'Synchronized local file player' : currentVideo.url}
          </p>
        </div>

        {/* Emoji instant reactions bar */}
        <div className="glass-panel p-4 border-white/10 flex items-center justify-between gap-4">
          <span className="text-xs font-mono uppercase text-text-secondary tracking-wider hidden sm:inline">React:</span>
          <div className="flex flex-1 justify-around max-w-lg">
            {[
              { emoji: '🔥', icon: <Flame className="w-4 h-4 text-neon-pink" /> },
              { emoji: '😂', icon: <Laugh className="w-4 h-4 text-neon-cyan" /> },
              { emoji: '❤️', icon: <Heart className="w-4 h-4 text-red-500" /> },
              { emoji: '😮', label: '😮' },
              { emoji: '😢', label: '😢' },
              { emoji: '🚀', label: '🚀' },
              { emoji: '👍', label: '👍' }
            ].map((item, idx) => (
              <button
                key={idx}
                onClick={() => sendReaction(item.emoji)}
                className="p-2 rounded bg-white/5 hover:bg-white/15 hover:scale-115 active:scale-95 transition-all text-xl flex items-center justify-center cursor-pointer"
              >
                {item.icon || item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Drive New Video Form (URL loader) */}
        {(!isLocked || isHost) && (
          <div className="glass-panel p-5 border-white/10">
            <h3 className="text-sm font-mono uppercase tracking-wider text-neon-cyan mb-4 flex items-center gap-1.5">
              <Tv className="w-4 h-4" />
              Drive New Video Source
            </h3>
            <form onSubmit={handleDriveVideo} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-text-secondary">Source Type</label>
                  <select
                    value={inputVideoType}
                    onChange={(e) => setInputVideoType(e.target.value)}
                    className="input-neon text-xs py-2 bg-black/95 border-neon-cyan/50 focus:border-neon-cyan outline-none rounded"
                  >
                    <option value="url">Direct Video Link (MP4, WebM)</option>
                    <option value="hls">HLS Playlist Link (.m3u8)</option>
                    <option value="youtube">YouTube Video Link</option>
                    <option value="file">Local Video File (Sync Local Playback)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="text-xs text-text-secondary">
                    {inputVideoType === 'file' ? 'Local Sync Filename' : 'Video Stream Source URL'}
                  </label>
                  {inputVideoType === 'file' ? (
                    <div className="input-neon text-xs text-text-muted flex items-center gap-1.5 py-2.5">
                      <FolderOpen className="w-4 h-4 text-neon-pink" />
                      Select a file inside the player above to initiate.
                    </div>
                  ) : (
                    <input
                      type="text"
                      placeholder="Paste stream link here..."
                      value={inputUrl}
                      onChange={(e) => setInputUrl(e.target.value)}
                      className="input-neon text-xs py-2"
                      required
                    />
                  )}
                </div>
              </div>

              <div className="flex gap-4 items-end">
                <div className="flex-1 flex flex-col gap-1.5">
                  <label className="text-xs text-text-secondary">Custom Video Title (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. My Movie Sync Room"
                    value={inputTitle}
                    onChange={(e) => setInputTitle(e.target.value)}
                    className="input-neon text-xs py-2"
                  />
                </div>
                <button 
                  type="submit" 
                  className="btn-neon btn-neon-pink text-xs py-2.5 px-5 h-[38px] shrink-0"
                  disabled={inputVideoType === 'file'}
                >
                  Drive Video
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* RIGHT SIDEBAR: Chat + Active Users List + Google Drive Extractors */}
      <div className="w-full md:w-80 flex flex-col gap-4 max-h-full">
        
        {/* Active Co-pilots Card */}
        <div className="glass-panel p-4 border-white/10 flex flex-col gap-3 shrink-0">
          <h3 className="text-sm font-mono uppercase tracking-wider text-neon-cyan flex items-center gap-2">
            <Users className="w-4 h-4" />
            Co-Pilots ({users.length})
          </h3>
          <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-white"
              >
                <span 
                  className="w-1.5 h-1.5 rounded-full" 
                  style={{ backgroundColor: u.color, boxShadow: `0 0 6px ${u.color}` }}
                />
                <span className="truncate max-w-[80px]">{u.name}</span>
                {u.id === hostId && <span className="text-[9px] text-neon-pink font-bold border border-neon-pink/30 px-1 rounded uppercase">Host</span>}
                <span className="text-[10px] text-text-muted">
                  {u.isPlaying ? '▶' : '⏸'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Chat Widget Panel */}
        <div className="glass-panel border-white/10 flex-1 flex flex-col overflow-hidden min-h-[180px]">
          <div className="px-4 py-3 border-b border-white/5 bg-white/2 flex justify-between items-center shrink-0">
            <h3 className="text-xs font-mono uppercase tracking-widest text-text-secondary">Radio Chat</h3>
            <span className="w-2 h-2 rounded-full bg-neon-green pulse-glowing" />
          </div>

          {/* Messages body */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 min-h-0">
            {messages.length === 0 ? (
              <div className="flex-1 flex flex-col justify-center items-center text-center p-4 text-text-muted">
                <AlertCircle className="w-8 h-8 text-text-muted/40 mb-2" />
                <p className="text-xs italic">Highway frequencies clear. Send a message to start chat transmissions!</p>
              </div>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="flex flex-col gap-0.5 max-w-full">
                  <div className="flex items-baseline gap-1.5">
                    <span 
                      className="text-[11px] font-bold" 
                      style={{ color: m.color, textShadow: `0 0 3px ${m.color}20` }}
                    >
                      {m.sender}
                    </span>
                    <span className="text-[9px] text-text-muted">
                      {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-xs text-white bg-white/5 px-2.5 py-1.5 rounded-r-lg rounded-bl-lg border-l-2 word-break break-all" style={{ borderLeftColor: m.color }}>
                    {m.text}
                  </p>
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat input footer */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              sendChat(chatInput.trim());
              setChatInput('');
            }}
            className="p-3 border-t border-white/5 bg-white/2 flex gap-2 shrink-0"
          >
            <input
              type="text"
              placeholder="Send message..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="input-neon text-xs py-1.5 px-3 flex-1"
            />
            <button type="submit" className="btn-neon text-xs py-1.5 px-2.5">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Collapsible Google Drive & Stream Link Guide Drawer */}
        <div className="glass-panel border-white/10 shrink-0">
          <button
            onClick={() => setShowGuide(!showGuide)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-mono uppercase tracking-wider text-text-secondary hover:text-neon-cyan transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-neon-cyan" />
              Stream URL Extraction Wizard
            </span>
            {showGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          
          {showGuide && (
            <div className="px-4 pb-4 border-t border-white/5 text-xs text-text-secondary flex flex-col gap-3 max-h-60 overflow-y-auto">
              <div className="pt-3">
                <p className="text-white font-bold mb-1">🚗 How to Play Google Drive Videos:</p>
                <ol className="list-decimal pl-4 flex flex-col gap-1">
                  <li>Upload video to Google Drive.</li>
                  <li>Set sharing setting to "Anyone with the link can view".</li>
                  <li>Copy the share URL. It looks like: <code className="text-[10px] text-neon-cyan">.../file/d/VIDEO_ID/view...</code></li>
                  <li>Extract the <code className="text-[10px] text-neon-cyan">VIDEO_ID</code> segment from the link.</li>
                  <li>Convert it to a direct link: <code className="text-[10px] text-neon-pink">https://docs.google.com/uc?export=download&id=VIDEO_ID</code></li>
                  <li>Select "Direct Video Link" inside Live Drive, paste this URL, and drive it!</li>
                </ol>
              </div>

              <div className="border-t border-white/5 pt-2">
                <p className="text-white font-bold mb-1">📺 Playing `.m3u8` / HLS Content:</p>
                <p className="leading-relaxed">
                  Use Chrome DevTools. Press F12, go to the <strong>Network</strong> tab, filter by <strong>"Fetch/XHR"</strong> or <strong>"m3u8"</strong>, play the video on any streaming platform, copy the `.m3u8` URL, and paste it with "HLS Playlist Link" selected!
                </p>
              </div>

              <div className="border-t border-white/5 pt-2">
                <p className="text-white font-bold mb-1">📁 Playing Local Files Together:</p>
                <p className="leading-relaxed">
                  Both select the "Local Video File" option, upload the exact same file, and enjoy synchronized playback completely serverless!
                </p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
