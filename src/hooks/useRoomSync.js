import { useEffect, useRef, useState } from 'react';
import mqtt from 'mqtt';

// Generate a random client/user ID and a stunning user neon color
const generateId = () => 'user_' + Math.random().toString(36).substring(2, 9);
const neonColors = ['#00f0ff', '#ff007f', '#39ff14', '#ffee00', '#ff00aa', '#00ffcc', '#bf00ff'];
const randomColor = () => neonColors[Math.floor(Math.random() * neonColors.length)];

export function useRoomSync(roomId, initialUsername) {
  const [connected, setConnected] = useState(false);
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reactions, setReactions] = useState([]);
  const [currentVideo, setCurrentVideo] = useState({
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    title: 'Big Buck Bunny (Default)',
    type: 'url'
  });
  const [isLocked, setIsLocked] = useState(false);
  const [hostId, setHostId] = useState(null);
  const [playerSyncCommand, setPlayerSyncCommand] = useState(null); // { type, time, triggerBy }

  const clientRef = useRef(null);
  const myUserIdRef = useRef(generateId());
  const myColorRef = useRef(randomColor());
  const usernameRef = useRef(initialUsername || 'Anonymous Driver');
  const lastHeartbeatSentRef = useRef(0);
  const usersMapRef = useRef(new Map());

  // Update username ref when changed
  useEffect(() => {
    if (initialUsername) {
      usernameRef.value = initialUsername;
    }
  }, [initialUsername]);

  const userId = myUserIdRef.current;
  const userColor = myColorRef.current;

  // Function to broadcast a message to the room
  const publish = (type, payload = {}) => {
    if (!clientRef.current || !connected) return;
    
    const message = {
      type,
      userId,
      sender: usernameRef.current || 'Anonymous Driver',
      color: userColor,
      payload,
      timestamp: Date.now()
    };
    
    const topic = `livedrive/rooms/${roomId}`;
    clientRef.current.publish(topic, JSON.stringify(message), { qos: 0 });
  };

  useEffect(() => {
    if (!roomId) return;

    // Use a robust secure public broker via WebSockets
    const brokerUrl = 'wss://broker.emqx.io:8084/mqtt';
    
    const client = mqtt.connect(brokerUrl, {
      clientId: `livedrive_client_${userId}`,
      keepalive: 30,
      reconnectPeriod: 2000,
      connectTimeout: 5000,
      clean: true
    });

    clientRef.current = client;

    client.on('connect', () => {
      setConnected(true);
      const topic = `livedrive/rooms/${roomId}`;
      client.subscribe(topic, (err) => {
        if (!err) {
          // Announce presence immediately
          publish('join', { videoUrl: currentVideo.url, title: currentVideo.title });
        }
      });
    });

    client.on('message', (topic, rawMessage) => {
      try {
        const msg = JSON.parse(rawMessage.toString());
        if (!msg || !msg.type || !msg.userId) return;

        // Skip processing self-sent events for standard messages except some actions
        const isSelf = msg.userId === userId;

        // Manage active user state (presence track)
        if (msg.type === 'join' || msg.type === 'heartbeat' || msg.type === 'state_response') {
          const uMap = usersMapRef.current;
          uMap.set(msg.userId, {
            id: msg.userId,
            name: msg.sender,
            color: msg.color,
            lastSeen: Date.now(),
            progress: msg.payload?.progress || 0,
            isPlaying: msg.payload?.isPlaying || false
          });
          
          // If they joined and we are the host, reply with our state to update them!
          if (msg.type === 'join' && !isSelf && hostId === userId) {
            publish('state_response', {
              progress: document.querySelector('video')?.currentTime || 0,
              isPlaying: !(document.querySelector('video')?.paused ?? true),
              video: currentVideo,
              isLocked,
              hostId
            });
          }

          // Automatically set first active user as host if no host defined
          if (!hostId && msg.type === 'join') {
            setHostId(msg.userId);
          }

          // If responding state, let's synchronize host and video if we just joined!
          if (msg.type === 'state_response' && msg.payload?.hostId) {
            setHostId(msg.payload.hostId);
            setIsLocked(msg.payload.isLocked);
            if (msg.payload.video && msg.payload.video.url !== currentVideo.url) {
              setCurrentVideo(msg.payload.video);
            }
          }

          // Convert map to list for render
          setUsers(Array.from(uMap.values()));
        }

        if (msg.type === 'leave') {
          const uMap = usersMapRef.current;
          uMap.delete(msg.userId);
          setUsers(Array.from(uMap.values()));
          if (hostId === msg.userId) {
            // Pick a new host if host left
            const nextHost = Array.from(uMap.keys())[0] || userId;
            setHostId(nextHost);
          }
        }

        // Handle Chat messages
        if (msg.type === 'chat') {
          setMessages((prev) => [
            ...prev,
            {
              id: msg.payload.id || Math.random().toString(),
              sender: msg.sender,
              color: msg.color,
              text: msg.payload.text,
              timestamp: msg.timestamp,
              isSelf
            }
          ]);
        }

        // Handle emoji bursts
        if (msg.type === 'reaction' && !isSelf) {
          setReactions((prev) => [
            ...prev,
            {
              id: msg.payload.id,
              emoji: msg.payload.emoji,
              x: Math.random() * 60 + 20, // percentage position
              dx: (Math.random() - 0.5) * 150,
              dr: (Math.random() - 0.5) * 90
            }
          ]);
        }

        // Handle Player synchronizations
        if (!isSelf) {
          if (msg.type === 'play') {
            setPlayerSyncCommand({ type: 'play', time: msg.payload.time, triggerBy: msg.sender });
          } else if (msg.type === 'pause') {
            setPlayerSyncCommand({ type: 'pause', time: msg.payload.time, triggerBy: msg.sender });
          } else if (msg.type === 'seek') {
            setPlayerSyncCommand({ type: 'seek', time: msg.payload.time, triggerBy: msg.sender });
          } else if (msg.type === 'source_change') {
            setCurrentVideo({
              url: msg.payload.url,
              title: msg.payload.title,
              type: msg.payload.type
            });
            // Reset player command to load fresh source
            setPlayerSyncCommand({ type: 'load', time: 0, triggerBy: msg.sender });
          } else if (msg.type === 'host_lock') {
            setIsLocked(msg.payload.isLocked);
            setHostId(msg.payload.hostId);
          }
        }

      } catch (err) {
        console.error('MQTT message parsing error:', err);
      }
    });

    client.on('error', (err) => {
      console.error('MQTT error:', err);
      setConnected(false);
    });

    client.on('close', () => {
      setConnected(false);
    });

    // Cleanup active user interval check
    const cleanupInterval = setInterval(() => {
      const now = Date.now();
      const uMap = usersMapRef.current;
      let changed = false;

      uMap.forEach((u, key) => {
        // If we haven't seen a heartbeat in 10 seconds, remove user
        if (now - u.lastSeen > 10000 && u.id !== userId) {
          uMap.delete(key);
          changed = true;
          if (hostId === key) {
            const nextHost = Array.from(uMap.keys())[0] || userId;
            setHostId(nextHost);
          }
        }
      });

      if (changed) {
        setUsers(Array.from(uMap.values()));
      }

      // Proactively send heartbeat
      if (client.connected) {
        const videoElement = document.querySelector('video');
        const progress = videoElement ? videoElement.currentTime : 0;
        const isPlaying = videoElement ? !videoElement.paused : false;

        // Keep local user in map as well
        uMap.set(userId, {
          id: userId,
          name: usernameRef.current || 'Anonymous Driver',
          color: userColor,
          lastSeen: now,
          progress,
          isPlaying
        });
        setUsers(Array.from(uMap.values()));

        publish('heartbeat', { progress, isPlaying });
      }
    }, 3000);

    return () => {
      clearInterval(cleanupInterval);
      if (clientRef.current) {
        publish('leave');
        clientRef.current.end(true);
      }
    };
  }, [roomId]);

  // Command publishers (exposed to local components to send updates to peers)
  const sendPlay = (time) => publish('play', { time });
  const sendPause = (time) => publish('pause', { time });
  const sendSeek = (time) => publish('seek', { time });
  
  const sendSourceChange = (url, title, type) => {
    setCurrentVideo({ url, title, type });
    publish('source_change', { url, title, type });
  };

  const sendHostLock = (lockStatus) => {
    setIsLocked(lockStatus);
    setHostId(userId);
    publish('host_lock', { isLocked: lockStatus, hostId: userId });
  };

  const sendChat = (text) => {
    const id = Math.random().toString(36).substring(2, 9);
    // Add local chat message instantly to state
    setMessages((prev) => [
      ...prev,
      {
        id,
        sender: usernameRef.current || 'Anonymous Driver',
        color: userColor,
        text,
        timestamp: Date.now(),
        isSelf: true
      }
    ]);
    publish('chat', { id, text });
  };

  const sendReaction = (emoji) => {
    const id = Math.random().toString(36).substring(2, 9);
    // Render local emoji burst instantly
    setReactions((prev) => [
      ...prev,
      {
        id,
        emoji,
        x: Math.random() * 60 + 20,
        dx: (Math.random() - 0.5) * 150,
        dr: (Math.random() - 0.5) * 90
      }
    ]);
    publish('reaction', { id, emoji });
  };

  const cleanReaction = (id) => {
    setReactions((prev) => prev.filter((r) => r.id !== id));
  };

  return {
    connected,
    users,
    myUserId: userId,
    myColor: userColor,
    messages,
    reactions,
    currentVideo,
    isLocked,
    hostId,
    playerSyncCommand,
    clearPlayerCommand: () => setPlayerSyncCommand(null),
    sendPlay,
    sendPause,
    sendSeek,
    sendSourceChange,
    sendHostLock,
    sendChat,
    sendReaction,
    cleanReaction
  };
}
