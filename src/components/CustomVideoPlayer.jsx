import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize, 
  Lock, 
  Unlock, 
  RefreshCw, 
  Upload, 
  Video, 
  Settings,
  Tv
} from 'lucide-react';

// Helper to extract YouTube ID
const getYoutubeVideoId = (url) => {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2].length === 11) ? match[2] : null;
};

// Helper to format timestamps (e.g. 01:23:45)
const formatTime = (seconds) => {
  if (isNaN(seconds)) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hrs > 0) {
    return `${hrs}:${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

export default function CustomVideoPlayer({ 
  video, 
  isLocked, 
  hostId, 
  myUserId, 
  syncCommand, 
  clearCommand,
  onPlay, 
  onPause, 
  onSeek,
  onLocalFileSelected,
  hostName
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [localFile, setLocalFile] = useState(null);
  const [localFileUrl, setLocalFileUrl] = useState('');
  const [playerType, setPlayerType] = useState('html5'); // html5, hls, youtube

  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const ytContainerId = 'youtube-player-container';
  const isSyncingRef = useRef(false); // Prevents event feedback loops during remote commands

  const isHost = !hostId || hostId === myUserId;
  const canControl = !isLocked || isHost;

  // Initialize and load YouTube API dynamically
  const initYoutubePlayer = useCallback((videoId) => {
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      
      window.onYouTubeIframeAPIReady = () => {
        createYTPlayer(videoId);
      };
    } else {
      createYTPlayer(videoId);
    }
  }, []);

  const createYTPlayer = (videoId) => {
    // If player exists, destroy it first
    if (ytPlayerRef.current) {
      try {
        ytPlayerRef.current.destroy();
      } catch (e) {
        console.error(e);
      }
    }

    ytPlayerRef.current = new window.YT.Player(ytContainerId, {
      videoId: videoId,
      playerVars: {
        autoplay: isPlaying ? 1 : 0,
        controls: 1, // Keep native controls for mobile accessibility
        disablekb: 0,
        fs: 1,
        rel: 0,
        showinfo: 0,
        modestbranding: 1
      },
      events: {
        onReady: (event) => {
          setDuration(event.target.getDuration());
          event.target.setVolume(volume * 100);
          if (isMuted) event.target.mute();
        },
        onStateChange: (event) => {
          if (isSyncingRef.current) return;

          // YT.PlayerState: UNSTARTED (-1), ENDED (0), PLAYING (1), PAUSED (2), BUFFERING (3), CUED (5)
          const state = event.data;
          const time = event.target.getCurrentTime();
          
          if (state === window.YT.PlayerState.PLAYING) {
            setIsPlaying(true);
            if (canControl) onPlay(time);
          } else if (state === window.YT.PlayerState.PAUSED) {
            setIsPlaying(false);
            if (canControl) onPause(time);
          }
        }
      }
    });
  };

  // Poll YouTube Current Time
  useEffect(() => {
    let interval;
    if (playerType === 'youtube' && ytPlayerRef.current && isPlaying) {
      interval = setInterval(() => {
        if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
          setCurrentTime(ytPlayerRef.current.getCurrentTime());
          const dur = ytPlayerRef.current.getDuration();
          if (dur && dur !== duration) setDuration(dur);
        }
      }, 500);
    }
    return () => clearInterval(interval);
  }, [playerType, isPlaying, duration]);

  // Determine Player Type based on url source
  useEffect(() => {
    const url = video.type === 'file' ? localFileUrl : video.url;
    const ytId = getYoutubeVideoId(url);

    if (ytId) {
      setPlayerType('youtube');
      initYoutubePlayer(ytId);
    } else if (url && (url.includes('.m3u8') || video.type === 'hls')) {
      setPlayerType('hls');
    } else {
      setPlayerType('html5');
    }
    setIsPlaying(false);
    setCurrentTime(0);
  }, [video, localFileUrl, initYoutubePlayer]);

  // Handle HLS Playback setup
  useEffect(() => {
    const videoEl = videoRef.current;
    if (playerType !== 'hls' || !videoEl) return;

    let hls;
    const url = video.url;

    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true
      });
      hls.loadSource(url);
      hls.attachMedia(videoEl);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setDuration(videoEl.duration);
      });
    } else if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
      // For Safari native M3U8 support
      videoEl.src = url;
    }

    return () => {
      if (hls) {
        hls.destroy();
      }
    };
  }, [video.url, playerType]);

  // Handle Sync Commands from peers via Hook
  useEffect(() => {
    if (!syncCommand) return;
    
    // Flag to prevent sending triggers back to peers
    isSyncingRef.current = true;
    const { type, time } = syncCommand;

    if (playerType === 'youtube') {
      const yt = ytPlayerRef.current;
      if (yt && typeof yt.getPlayerState === 'function') {
        if (type === 'play') {
          yt.seekTo(time, true);
          yt.playVideo();
          setIsPlaying(true);
        } else if (type === 'pause') {
          yt.pauseVideo();
          setIsPlaying(false);
          yt.seekTo(time, true);
        } else if (type === 'seek') {
          yt.seekTo(time, true);
          setCurrentTime(time);
        } else if (type === 'load') {
          yt.cueVideoById(getYoutubeVideoId(video.url));
          setIsPlaying(false);
          setCurrentTime(0);
        }
      }
    } else {
      const videoEl = videoRef.current;
      if (videoEl) {
        if (type === 'play') {
          videoEl.currentTime = time;
          videoEl.play().catch(err => console.log("Play interrupted: ", err));
          setIsPlaying(true);
        } else if (type === 'pause') {
          videoEl.pause();
          videoEl.currentTime = time;
          setIsPlaying(false);
        } else if (type === 'seek') {
          videoEl.currentTime = time;
          setCurrentTime(time);
        } else if (type === 'load') {
          videoEl.load();
          setIsPlaying(false);
          setCurrentTime(0);
        }
      }
    }

    // Reset sync flag after state application
    setTimeout(() => {
      isSyncingRef.current = false;
      clearCommand();
    }, 150);

  }, [syncCommand, playerType, clearCommand, video.url]);

  // Local Controls Handlers (play/pause/seek)
  const handlePlayPause = () => {
    if (!canControl) return;

    if (playerType === 'youtube') {
      const yt = ytPlayerRef.current;
      if (yt) {
        if (isPlaying) {
          yt.pauseVideo();
          setIsPlaying(false);
          onPause(yt.getCurrentTime());
        } else {
          yt.playVideo();
          setIsPlaying(true);
          onPlay(yt.getCurrentTime());
        }
      }
    } else {
      const videoEl = videoRef.current;
      if (videoEl) {
        if (isPlaying) {
          videoEl.pause();
          setIsPlaying(false);
          onPause(videoEl.currentTime);
        } else {
          videoEl.play().catch(err => console.error(err));
          setIsPlaying(true);
          onPlay(videoEl.currentTime);
        }
      }
    }
  };

  const handleSeekChange = (e) => {
    if (!canControl) return;
    const time = parseFloat(e.target.value);
    setCurrentTime(time);

    if (playerType === 'youtube') {
      const yt = ytPlayerRef.current;
      if (yt) {
        yt.seekTo(time, true);
        onSeek(time);
      }
    } else {
      const videoEl = videoRef.current;
      if (videoEl) {
        videoEl.currentTime = time;
        onSeek(time);
      }
    }
  };

  // Volume & Mute Control Handlers
  const handleVolumeChange = (e) => {
    const vol = parseFloat(e.target.value);
    setVolume(vol);
    setIsMuted(vol === 0);

    if (playerType === 'youtube') {
      if (ytPlayerRef.current) {
        ytPlayerRef.current.setVolume(vol * 100);
        if (vol === 0) ytPlayerRef.current.mute();
        else ytPlayerRef.current.unMute();
      }
    } else {
      if (videoRef.current) {
        videoRef.current.volume = vol;
        videoRef.current.muted = vol === 0;
      }
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (playerType === 'youtube') {
      if (ytPlayerRef.current) {
        if (nextMuted) {
          ytPlayerRef.current.mute();
        } else {
          ytPlayerRef.current.unMute();
          ytPlayerRef.current.setVolume(volume * 100);
        }
      }
    } else {
      if (videoRef.current) {
        videoRef.current.muted = nextMuted;
      }
    }
  };

  // Speed Control Handler
  const handleSpeedChange = (speed) => {
    setPlaybackSpeed(speed);
    setShowSpeedMenu(false);

    if (playerType === 'youtube') {
      if (ytPlayerRef.current && typeof ytPlayerRef.current.setPlaybackRate === 'function') {
        ytPlayerRef.current.setPlaybackRate(speed);
      }
    } else {
      if (videoRef.current) {
        videoRef.current.playbackRate = speed;
      }
    }
  };

  // Fullscreen Handler
  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (!isFullscreen) {
      if (container.requestFullscreen) container.requestFullscreen();
      else if (container.webkitRequestFullscreen) container.webkitRequestFullscreen();
      else if (container.mozRequestFullScreen) container.mozRequestFullScreen();
      else if (container.msRequestFullscreen) container.msRequestFullscreen();
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      else if (document.mozCancelFullScreen) document.mozCancelFullScreen();
      else if (document.msExitFullscreen) document.msExitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Listen to standard escape fullscreen exits
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(
        !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement)
      );
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    document.addEventListener('mozfullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
      document.removeEventListener('mozfullscreenchange', onFullscreenChange);
    };
  }, []);

  // Sync to Room (calculates sync time or re-seeks to catch up)
  const handleForceResync = () => {
    if (playerType === 'youtube') {
      const yt = ytPlayerRef.current;
      if (yt && typeof yt.getCurrentTime === 'function') {
        const t = yt.getCurrentTime();
        onSeek(t);
      }
    } else {
      const videoEl = videoRef.current;
      if (videoEl) {
        onSeek(videoEl.currentTime);
      }
    }
  };

  // Local File Selector loading
  const handleLocalFileSelection = (e) => {
    const file = e.target.files[0];
    if (file) {
      setLocalFile(file);
      const url = URL.createObjectURL(file);
      setLocalFileUrl(url);
      
      // Notify parent about file details so they can sync name with peers
      if (onLocalFileSelected) {
        onLocalFileSelected(file.name);
      }
    }
  };

  // Native HTML5 Events triggers
  const handleNativePlay = () => {
    if (isSyncingRef.current || playerType === 'youtube') return;
    setIsPlaying(true);
    if (canControl) onPlay(videoRef.current.currentTime);
  };

  const handleNativePause = () => {
    if (isSyncingRef.current || playerType === 'youtube') return;
    setIsPlaying(false);
    if (canControl) onPause(videoRef.current.currentTime);
  };

  const handleNativeTimeUpdate = () => {
    if (isSyncingRef.current || playerType === 'youtube') return;
    setCurrentTime(videoRef.current.currentTime);
  };

  const handleNativeLoadedMetadata = () => {
    if (playerType === 'youtube') return;
    setDuration(videoRef.current.duration);
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Interactive Drag/Drop Selector for Local Files */}
      {video.type === 'file' && !localFile && (
        <div className="glass-panel p-8 border-dashed border-2 flex flex-col items-center justify-center text-center gap-4 cursor-pointer hover:border-neon-cyan transition-all">
          <input 
            type="file" 
            accept="video/*" 
            onChange={handleLocalFileSelection} 
            className="hidden" 
            id="local-video-picker" 
          />
          <label htmlFor="local-video-picker" className="flex flex-col items-center gap-2 cursor-pointer w-full h-full">
            <Upload className="w-12 h-12 text-neon-cyan pulse-glowing" />
            <h3 className="text-xl font-bold">Upload Local Video File</h3>
            <p className="text-sm text-text-secondary max-w-sm">
              Watch local movies, animations or clips in sync! Select your file. Your peers will do the same to join playback locally without server upload limits.
            </p>
            <div className="btn-neon mt-2">
              Select Video File
            </div>
          </label>
        </div>
      )}

      {/* Main Video Viewport */}
      {(video.type !== 'file' || localFile) && (
        <div 
          ref={containerRef} 
          className="video-container glass-panel border-neon-cyan group"
        >
          {/* Padlock Guard Indicator */}
          {isLocked && !isHost && (
            <div className="absolute top-4 right-4 bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-neon-pink flex items-center gap-2 z-20 text-xs text-neon-pink font-semibold">
              <Lock className="w-3.5 h-3.5" />
              Locked by Host: {hostName || 'Host'}
            </div>
          )}

          {/* YouTube Player Container */}
          <div 
            id={ytContainerId} 
            className={`w-full h-full absolute top-0 left-0 ${playerType === 'youtube' ? 'pointer-events-auto' : 'pointer-events-none opacity-0'}`}
          />

          {/* Standard HTML5 / HLS Media Element */}
          {playerType !== 'youtube' && (
            <video
              ref={videoRef}
              className="w-full h-full object-contain"
              onPlay={handleNativePlay}
              onPause={handleNativePause}
              onTimeUpdate={handleNativeTimeUpdate}
              onLoadedMetadata={handleNativeLoadedMetadata}
              onClick={handlePlayPause}
              playsInline
            />
          )}

          {/* Customized Control Bar Skin */}
          <div className="custom-player-controls">
            {/* Timeline Progress Bar */}
            <div className="flex items-center gap-4 w-full">
              <input
                type="range"
                min={0}
                max={duration || 100}
                value={currentTime}
                onChange={handleSeekChange}
                className="timeline-slider"
                disabled={!canControl}
              />
            </div>

            {/* Panel Buttons */}
            <div className="flex items-center justify-between w-full text-sm">
              <div className="flex items-center gap-4">
                <button 
                  onClick={handlePlayPause}
                  disabled={!canControl}
                  className="p-1.5 rounded hover:bg-white/10 text-white disabled:opacity-40 transition-colors"
                >
                  {isPlaying ? <Pause className="w-5 h-5 text-neon-pink" /> : <Play className="w-5 h-5 text-neon-cyan" />}
                </button>

                {/* Resync Engine Indicator */}
                <button 
                  onClick={handleForceResync}
                  className="p-1.5 rounded hover:bg-white/10 text-white flex items-center gap-1.5 hover:text-neon-cyan transition-colors"
                  title="Resync playhead with room"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span className="text-xs hidden sm:inline">Force Sync</span>
                </button>

                {/* Volume Level Controls */}
                <div className="flex items-center gap-2">
                  <button onClick={toggleMute} className="p-1.5 rounded hover:bg-white/10 text-white transition-colors">
                    {isMuted ? <VolumeX className="w-5 h-5 text-neon-pink" /> : <Volume2 className="w-5 h-5 text-neon-cyan" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="volume-slider"
                  />
                </div>

                {/* Timestamp Display */}
                <div className="text-text-secondary text-xs">
                  <span className="text-white">{formatTime(currentTime)}</span>
                  <span> / </span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Source Status Flag */}
                <div className="hidden md:flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/5 border border-white/10 text-xs text-text-secondary">
                  <Tv className="w-3.5 h-3.5 text-neon-cyan" />
                  Source: <span className="text-white font-medium capitalize">{video.type === 'file' ? 'Local Video File' : playerType}</span>
                </div>

                {/* Playback Speed Controller Menu */}
                <div className="relative">
                  <button 
                    onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                    className="p-1.5 rounded hover:bg-white/10 text-white flex items-center gap-1 hover:text-neon-cyan transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                    <span className="text-xs">{playbackSpeed}x</span>
                  </button>
                  {showSpeedMenu && (
                    <div className="absolute bottom-10 right-0 bg-black/95 border border-neon-cyan rounded-lg shadow-lg py-1 w-24 flex flex-col z-30">
                      {[0.5, 1, 1.25, 1.5, 2].map((speed) => (
                        <button
                          key={speed}
                          onClick={() => handleSpeedChange(speed)}
                          className={`px-3 py-1.5 text-left text-xs hover:bg-neon-cyan hover:text-black transition-colors ${playbackSpeed === speed ? 'text-neon-cyan font-bold' : 'text-white'}`}
                        >
                          {speed}x
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Fullscreen Button */}
                <button onClick={toggleFullscreen} className="p-1.5 rounded hover:bg-white/10 text-white hover:text-neon-cyan transition-colors">
                  {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Local Video Loaded Panel Reset */}
      {video.type === 'file' && localFile && (
        <div className="flex items-center justify-between px-4 py-2 bg-white/5 border border-white/15 rounded-lg text-xs">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-neon-cyan" />
            <span className="text-white font-semibold">Loaded:</span>
            <span className="text-text-secondary italic">{localFile.name} ({(localFile.size / (1024 * 1024)).toFixed(1)} MB)</span>
          </div>
          <button 
            onClick={() => {
              setLocalFile(null);
              setLocalFileUrl('');
            }}
            className="text-neon-pink hover:underline"
          >
            Reset File
          </button>
        </div>
      )}
    </div>
  );
}
