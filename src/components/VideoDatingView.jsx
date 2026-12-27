import React, { useEffect, useRef, useState } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  Heart,
  Sparkles,
  Users,
  Clock,
  Plus,
  RefreshCw,
  Camera,
  SwitchCamera,
  Volume2
} from 'lucide-react';
import { apiRequest } from '../api.js';

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' },
    {
      urls: [
        'turn:openrelay.metered.ca:80',
        'turn:openrelay.metered.ca:443',
        'turn:openrelay.metered.ca:443?transport=tcp'
      ],
      username: 'openrelayproject',
      credential: 'openrelayproject'
    }
  ],
  iceCandidatePoolSize: 6
};

// Creates a smooth animated canvas video stream if the user has no physical webcam
function createDemoCanvasStream(name = 'You') {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  let frame = 0;

  const draw = () => {
    frame += 1;
    const grad = ctx.createLinearGradient(0, 0, 640, 480);
    grad.addColorStop(0, '#1e102b');
    grad.addColorStop(0.5, '#3b1234');
    grad.addColorStop(1, '#12192c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 480);

    for (let i = 0; i < 4; i++) {
      const x = 320 + Math.sin(frame * 0.02 + i * 1.5) * 180;
      const y = 240 + Math.cos(frame * 0.017 + i * 1.8) * 120;
      ctx.beginPath();
      ctx.arc(x, y, 55 + i * 10, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(225, 29, 72, 0.18)' : 'rgba(245, 158, 11, 0.14)';
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(320, 200, 64, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fb7185';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name.slice(0, 2).toUpperCase(), 320, 215);

    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText(`${name} (Virtual Camera)`, 320, 310);
    ctx.fillStyle = '#fda4af';
    ctx.font = '16px Inter, sans-serif';
    ctx.fillText('Live Video Dating Stream Active', 320, 344);
  };

  draw();
  const interval = setInterval(draw, 60);
  const stream = canvas.captureStream(15);
  stream._demoInterval = interval;
  return stream;
}

export default function VideoDatingView({
  user,
  config,
  wsRef,
  subscribeWs,
  onGoToStore,
  showToast
}) {
  const [events, setEvents] = useState([]);
  const [activeEvent, setActiveEvent] = useState(null);
  const [roomState, setRoomState] = useState('idle'); // idle | lobby | waiting | connected
  const [roomId, setRoomId] = useState(null);
  const [partner, setPartner] = useState(null);
  const [partnerMatch, setPartnerMatch] = useState(null);
  const [camEnabled, setCamEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [facingMode, setFacingMode] = useState('user');
  const [usingVirtualCam, setUsingVirtualCam] = useState(false);
  const [rtcStatus, setRtcStatus] = useState('idle'); // idle | connecting | connected | relay
  const [remoteHasVideo, setRemoteHasVideo] = useState(false);
  const [remoteRelayFrame, setRemoteRelayFrame] = useState('');
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300);
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [sparkSent, setSparkSent] = useState(false);
  const [mutualSpark, setMutualSpark] = useState(false);

  const [showHostModal, setShowHostModal] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventScope, setNewEventScope] = useState('All Canada');

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const pcRef = useRef(null);
  const pendingIceRef = useRef([]);
  const activeEventRef = useRef(null);
  const roomIdRef = useRef(null);
  const signalChainRef = useRef(Promise.resolve());
  const relaySendTimerRef = useRef(null);
  const relayFallbackTimeoutRef = useRef(null);
  const rtcConnectedRef = useRef(false);

  useEffect(() => {
    activeEventRef.current = activeEvent;
  }, [activeEvent]);

  const ownedPacks = new Set(user.ownedEmojiPacks || []);
  const availablePaidEmojis = (config?.paidEmojiPacks || [])
    .filter((p) => ownedPacks.has(p.id))
    .flatMap((p) => p.emojis.map((e) => ({ ...e, paid: true, packName: p.name })));

  async function loadEvents() {
    try {
      const data = await apiRequest('/api/video-events');
      setEvents(data.events || []);
    } catch (err) {
      showToast(err.message);
    }
  }

  useEffect(() => {
    loadEvents();
    return () => {
      cleanupMediaAndRtc();
    };
  }, []);

  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
      localVideoRef.current.play().catch(() => {});
    }
  }, [activeEvent, roomState]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStreamRef.current && remoteHasVideo) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
      remoteVideoRef.current
        .play()
        .then(() => setAutoplayBlocked(false))
        .catch(() => setAutoplayBlocked(true));
    }
  }, [roomState, partner, remoteHasVideo]);

  useEffect(() => {
    if (roomState !== 'connected') return;
    const timer = setInterval(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [roomState]);

  function sendWs(payload) {
    if (wsRef.current && wsRef.current.readyState === 1) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }

  function stopRelaySender() {
    if (relaySendTimerRef.current) {
      clearInterval(relaySendTimerRef.current);
      relaySendTimerRef.current = null;
    }
    if (relayFallbackTimeoutRef.current) {
      clearTimeout(relayFallbackTimeoutRef.current);
      relayFallbackTimeoutRef.current = null;
    }
  }

  // Automatic WSS Video Relay Fallback when strict cellular/NAT blocks direct WebRTC P2P
  function startRelaySender(targetRoomId) {
    if (relaySendTimerRef.current || rtcConnectedRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');

    relaySendTimerRef.current = setInterval(() => {
      if (rtcConnectedRef.current || roomIdRef.current !== targetRoomId) {
        stopRelaySender();
        return;
      }
      const videoEl = localVideoRef.current;
      if (!videoEl || videoEl.readyState < 2) return;
      try {
        ctx.drawImage(videoEl, 0, 0, 320, 240);
        const frame = canvas.toDataURL('image/jpeg', 0.55);
        sendWs({ type: 'video_frame', roomId: targetRoomId, frame });
      } catch {
        // ignore transient frame error
      }
    }, 140); // ~7 FPS smooth fallback over HTTPS/WSS
  }

  async function startLocalMedia(desiredFacing = facingMode, forceRestart = false) {
    if (localStreamRef.current && !forceRestart) {
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
        localVideoRef.current.play().catch(() => {});
      }
      return localStreamRef.current;
    }

    if (forceRestart && localStreamRef.current) {
      if (localStreamRef.current._demoInterval) clearInterval(localStreamRef.current._demoInterval);
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: desiredFacing, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: true
      });
      localStreamRef.current = stream;
      setUsingVirtualCam(false);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.play().catch(() => {});
      }
      return stream;
    } catch {
      const demoStream = createDemoCanvasStream(`@${user.screenName}`);
      localStreamRef.current = demoStream;
      setUsingVirtualCam(true);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = demoStream;
        localVideoRef.current.play().catch(() => {});
      }
      showToast('Camera unavailable — Virtual Camera enabled so you can still connect!');
      return demoStream;
    }
  }

  function closePeerConnection() {
    stopRelaySender();
    rtcConnectedRef.current = false;
    pendingIceRef.current = [];
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    remoteStreamRef.current = null;
    setRemoteHasVideo(false);
    setRemoteRelayFrame('');
    setRtcStatus('idle');
    setAutoplayBlocked(false);
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
  }

  function cleanupMediaAndRtc() {
    closePeerConnection();
    roomIdRef.current = null;
    if (localStreamRef.current) {
      if (localStreamRef.current._demoInterval) {
        clearInterval(localStreamRef.current._demoInterval);
      }
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    sendWs({ type: 'leave_room' });
  }

  async function flushPendingIce() {
    const pc = pcRef.current;
    if (!pc || !pc.remoteDescription) return;
    const queued = [...pendingIceRef.current];
    pendingIceRef.current = [];
    for (const cand of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch {
        // ignore stale candidate
      }
    }
  }

  async function setupPeerConnection(activeRoomId, isInitiator) {
    closePeerConnection();
    roomIdRef.current = activeRoomId;
    setRtcStatus('connecting');
    const stream = await startLocalMedia();
    const pc = new RTCPeerConnection(ICE_CONFIG);
    pcRef.current = pc;

    const inboundStream = new MediaStream();
    remoteStreamRef.current = inboundStream;

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        remoteStreamRef.current = event.streams[0];
      } else if (event.track) {
        inboundStream.addTrack(event.track);
        remoteStreamRef.current = inboundStream;
      }
      setRemoteHasVideo(true);
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStreamRef.current;
        remoteVideoRef.current
          .play()
          .then(() => setAutoplayBlocked(false))
          .catch(() => setAutoplayBlocked(true));
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendWs({
          type: 'webrtc_ice',
          roomId: activeRoomId,
          candidate: event.candidate
        });
      }
    };

    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === 'connected') {
        rtcConnectedRef.current = true;
        stopRelaySender();
        setRtcStatus('connected');
      } else if (st === 'failed' || st === 'disconnected') {
        rtcConnectedRef.current = false;
        setRtcStatus('relay');
        startRelaySender(activeRoomId);
      } else if (st === 'connecting') {
        setRtcStatus('connecting');
      }
    };

    // If WebRTC P2P hasn't connected within 4.5s (e.g. cellular symmetric NAT), automatically activate WSS live video relay
    relayFallbackTimeoutRef.current = setTimeout(() => {
      if (!rtcConnectedRef.current && roomIdRef.current === activeRoomId) {
        setRtcStatus('relay');
        startRelaySender(activeRoomId);
      }
    }, 4500);

    if (isInitiator) {
      const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
      await pc.setLocalDescription(offer);
      sendWs({ type: 'webrtc_offer', roomId: activeRoomId, offer });
    }
  }

  // Strictly serialize all signaling messages so partner_found & webrtc_offer NEVER race!
  useEffect(() => {
    if (!subscribeWs) return;
    const unsubscribe = subscribeWs((msg) => {
      // Handle high-frequency relay video frames immediately outside the signaling queue
      if (msg.type === 'video_frame') {
        if (!rtcConnectedRef.current && msg.frame) {
          setRemoteRelayFrame(msg.frame);
          setRtcStatus('relay');
        }
        return;
      }

      signalChainRef.current = signalChainRef.current
        .then(async () => {
          if (msg.type === 'waiting_for_partner') {
            setRoomState('waiting');
          } else if (msg.type === 'partner_found') {
            setRoomId(msg.roomId);
            setPartner(msg.partner);
            setPartnerMatch(msg.matchPotential);
            setRoomState('connected');
            setSparkSent(false);
            setMutualSpark(false);
            setTimeLeft(activeEventRef.current?.roundSeconds || 300);
            showToast(`Connected face-to-face with @${msg.partner.screenName}!`);
            await setupPeerConnection(msg.roomId, msg.initiator);
          } else if (msg.type === 'webrtc_offer') {
            if (!pcRef.current) {
              await setupPeerConnection(msg.roomId, false);
            }
            if (pcRef.current.signalingState !== 'stable') {
              await pcRef.current.setLocalDescription({ type: 'rollback' }).catch(() => {});
            }
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.offer));
            await flushPendingIce();
            const answer = await pcRef.current.createAnswer();
            await pcRef.current.setLocalDescription(answer);
            sendWs({ type: 'webrtc_answer', roomId: msg.roomId, answer });
          } else if (msg.type === 'webrtc_answer') {
            if (pcRef.current && pcRef.current.signalingState === 'have-local-offer') {
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.answer));
              await flushPendingIce();
            }
          } else if (msg.type === 'webrtc_ice') {
            if (msg.candidate) {
              if (pcRef.current && pcRef.current.remoteDescription) {
                try {
                  await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.candidate));
                } catch {
                  // ignore
                }
              } else {
                pendingIceRef.current.push(msg.candidate);
              }
            }
          } else if (msg.type === 'partner_left') {
            closePeerConnection();
            roomIdRef.current = null;
            setPartner(null);
            setRoomState('lobby');
            showToast('Your video date partner left. Click "Find Face-to-Face Match" for your next date!');
          } else if (msg.type === 'video_reaction') {
            const id = `${Date.now()}-${Math.random()}`;
            const left = 18 + Math.random() * 64;
            setFloatingReactions((prev) => [...prev, { id, emoji: msg.emoji, fromName: msg.fromName, left }]);
            setTimeout(() => {
              setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
            }, 2700);
          } else if (msg.type === 'partner_sparked') {
            showToast(`${msg.fromName} sent you a Spark ❤️ during this video date!`);
          } else if (msg.type === 'mutual_video_spark') {
            setMutualSpark(true);
            showToast('Mutual Video Spark! You are now matched and can chat anytime!');
          }
        })
        .catch(() => {
          // keep signal chain alive even if one message fails
        });
    });
    return unsubscribe;
  }, [subscribeWs]);

  async function enterEvent(evt) {
    if (!user.subscription?.active) {
      showToast('Activate your $15.00 CAD/month membership to enter Live Video Dating Events.');
      onGoToStore();
      return;
    }
    setActiveEvent(evt);
    setRoomState('lobby');
    await startLocalMedia();
    sendWs({ type: 'join_event', eventId: evt.id });
  }

  function findNextMatch() {
    if (!activeEvent) return;
    setRoomState('waiting');
    setPartner(null);
    closePeerConnection();
    sendWs({ type: 'find_partner', eventId: activeEvent.id });
  }

  function leaveEvent() {
    cleanupMediaAndRtc();
    setActiveEvent(null);
    setPartner(null);
    setRoomId(null);
    setRoomState('idle');
    loadEvents();
  }

  function toggleCam() {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camEnabled;
    stream.getVideoTracks().forEach((t) => (t.enabled = next));
    setCamEnabled(next);
  }

  function toggleMic() {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micEnabled;
    stream.getAudioTracks().forEach((t) => (t.enabled = next));
    setMicEnabled(next);
  }

  async function switchPhoneCamera() {
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacing);
    const newStream = await startLocalMedia(nextFacing, true);
    if (pcRef.current) {
      const newVideoTrack = newStream.getVideoTracks()[0];
      const sender = pcRef.current.getSenders().find((s) => s.track && s.track.kind === 'video');
      if (sender && newVideoTrack) {
        await sender.replaceTrack(newVideoTrack);
      }
    }
  }

  function handleTapToPlayRemote() {
    if (remoteVideoRef.current) {
      remoteVideoRef.current
        .play()
        .then(() => setAutoplayBlocked(false))
        .catch(() => {});
    }
  }

  function sendVideoReaction(emoji) {
    if (!roomId) return;
    sendWs({ type: 'video_reaction', roomId, emoji });
  }

  function sendSpark() {
    if (!roomId) return;
    setSparkSent(true);
    sendWs({ type: 'video_spark', roomId });
    showToast('Spark sent! If they spark back, you instantly match.');
  }

  async function handleCreateEvent(e) {
    e.preventDefault();
    if (!newEventTitle.trim()) return;
    try {
      await apiRequest('/api/video-events', {
        method: 'POST',
        body: JSON.stringify({
          title: newEventTitle,
          locationScope: newEventScope,
          roundSeconds: 300
        })
      });
      setShowHostModal(false);
      setNewEventTitle('');
      loadEvents();
      showToast('Live Video Dating Event created!');
    } catch (err) {
      showToast(err.message);
    }
  }

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const ss = String(timeLeft % 60).padStart(2, '0');

  if (activeEvent) {
    const showRelayImg = !remoteHasVideo && Boolean(remoteRelayFrame);
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* Event Header */}
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="live-dot" />
              <span className="badge badge-rose">LIVE VIDEO DATING EVENT</span>
              {roomState === 'connected' && (
                <>
                  <span className="badge badge-gold">
                    <Clock size={12} /> Round Timer: {mm}:{ss}
                  </span>
                  <span className={`badge ${rtcStatus === 'connected' || rtcStatus === 'relay' ? 'badge-emerald' : 'badge-purple'}`}>
                    {rtcStatus === 'connected'
                      ? 'HD P2P Video Connected'
                      : rtcStatus === 'relay'
                      ? 'Live Relay Video Connected'
                      : 'Connecting Video...'}
                  </span>
                </>
              )}
            </div>
            <h2 style={{ fontSize: '1.5rem', marginTop: 4 }}>{activeEvent.title}</h2>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={findNextMatch}>
              <RefreshCw size={15} />{' '}
              {roomState === 'connected' ? 'Next Face-to-Face Date' : 'Find Face-to-Face Match'}
            </button>
            <button className="btn btn-secondary" onClick={leaveEvent}>
              <PhoneOff size={15} /> Leave Event
            </button>
          </div>
        </div>

        {/* Video Stage */}
        <div className="video-stage">
          {floatingReactions.map((r) => (
            <div key={r.id} className="floating-reaction" style={{ left: `${r.left}%` }}>
              <span>{r.emoji.symbol}</span>
              <span style={{ fontSize: '0.72rem', background: 'rgba(31,22,38,0.85)', color: '#fff', padding: '3px 10px', borderRadius: 999 }}>
                {r.fromName}: {r.emoji.label}
              </span>
            </div>
          ))}

          {/* Local Camera */}
          <div className="video-tile">
            <video ref={localVideoRef} autoPlay muted playsInline />
            <div className="video-label">
              <Camera size={14} color="#10b981" /> You (@{user.screenName}) {usingVirtualCam ? '• Virtual Cam' : ''}
            </div>
          </div>

          {/* Remote Partner Camera */}
          <div className="video-tile">
            {roomState === 'connected' && partner ? (
              <>
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: showRelayImg ? 'none' : 'block'
                  }}
                />
                {showRelayImg && (
                  <img
                    src={remoteRelayFrame}
                    alt={`@${partner.screenName} live camera`}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                )}
                {!remoteHasVideo && !remoteRelayFrame && (
                  <div style={{ position: 'absolute', textAlign: 'center', padding: 20 }}>
                    <Video size={34} color="#e11d48" style={{ marginBottom: 8 }} />
                    <div style={{ fontWeight: 700 }}>Connecting camera with @{partner.screenName}...</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Establishing encrypted live video stream
                    </div>
                  </div>
                )}
                {autoplayBlocked && remoteHasVideo && (
                  <button
                    className="btn btn-primary"
                    style={{ position: 'absolute', zIndex: 10 }}
                    onClick={handleTapToPlayRemote}
                  >
                    <Volume2 size={16} /> Tap to Start Partner Video &amp; Audio
                  </button>
                )}
                <div className="video-label">
                  <span className="live-dot" /> @{partner.screenName}, {partner.age} • {partner.location}
                </div>
                {partnerMatch && (
                  <div className="match-pill-overlay">
                    <div className="match-pct">{partnerMatch.overall}%</div>
                    <div className="match-label">{partnerMatch.tier}</div>
                  </div>
                )}
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: 28, maxWidth: 380 }}>
                <Video size={42} color="#e11d48" style={{ marginBottom: 12 }} />
                <h3 style={{ marginBottom: 8 }}>
                  {roomState === 'waiting'
                    ? 'Pairing you with a face-to-face match...'
                    : 'Ready for Face-to-Face Video Dating'}
                </h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                  {roomState === 'waiting'
                    ? 'Waiting for another member in this event to click "Find Face-to-Face Match".'
                    : 'Click "Find Face-to-Face Match" above to be paired live on camera with another member in this event.'}
                </p>
                {roomState !== 'waiting' && (
                  <button className="btn btn-primary" onClick={findNextMatch}>
                    <Sparkles size={15} /> Find Face-to-Face Match Now
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Controls + Live Paid Emoji Reactions */}
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className={`btn ${camEnabled ? 'btn-secondary' : 'btn-primary'} btn-sm`} onClick={toggleCam}>
              {camEnabled ? <Video size={15} /> : <VideoOff size={15} />}
              {camEnabled ? 'Camera On' : 'Camera Off'}
            </button>
            <button className={`btn ${micEnabled ? 'btn-secondary' : 'btn-primary'} btn-sm`} onClick={toggleMic}>
              {micEnabled ? <Mic size={15} /> : <MicOff size={15} />}
              {micEnabled ? 'Mic On' : 'Mic Muted'}
            </button>
            {!usingVirtualCam && (
              <button className="btn btn-secondary btn-sm" onClick={switchPhoneCamera} title="Switch Front / Back Camera">
                <SwitchCamera size={15} /> Flip Cam
              </button>
            )}
            {roomState === 'connected' && (
              <button
                className={`btn ${mutualSpark ? 'btn-gold' : 'btn-primary'} btn-sm`}
                onClick={sendSpark}
                disabled={sparkSent && !mutualSpark}
              >
                <Heart size={15} fill={sparkSent || mutualSpark ? '#fff' : 'none'} />
                {mutualSpark ? 'Mutual Match! ★' : sparkSent ? 'Spark Sent!' : 'Send Spark ❤️'}
              </button>
            )}
          </div>

          {roomState === 'connected' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.78rem', color: '#b45309', fontWeight: 700 }}>
                LIVE VIDEO REACTIONS:
              </span>
              {(availablePaidEmojis.length > 0 ? availablePaidEmojis.slice(0, 6) : (config?.freeEmojis || []).slice(0, 5)).map((em) => (
                <button
                  key={em.id}
                  className="btn btn-secondary btn-sm"
                  onClick={() => sendVideoReaction(em)}
                  title={`Send ${em.label} live on screen`}
                >
                  {em.symbol}
                </button>
              ))}
              {availablePaidEmojis.length === 0 && (
                <button className="btn btn-gold btn-sm" onClick={onGoToStore}>
                  Unlock Paid Video FX
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: '1.9rem' }}>Video Dating Events</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Meet face-to-face on live video — speed-dating rounds matched by your Compatibility Matrix.
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowHostModal(true)}>
          <Plus size={15} /> Host a Video Event
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
        {events.map((evt) => (
          <div key={evt.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="badge badge-rose">
                <span className="live-dot" /> {evt.status}
              </span>
              <span style={{ fontSize: '0.82rem', color: 'var(--emerald)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                <Users size={14} /> {evt.liveOnline} online
              </span>
            </div>

            <div>
              <h3 style={{ fontSize: '1.3rem', marginBottom: 6 }}>{evt.title}</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>{evt.subtitle}</p>
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div>📍 Scope: <strong style={{ color: 'var(--text)' }}>{evt.locationScope}</strong> • Ages {evt.ageRange}</div>
              <div>⏱️ Round Length: <strong style={{ color: 'var(--text)' }}>{Math.round(evt.roundSeconds / 60)} min face-to-face</strong></div>
              <div>🎙️ Host: {evt.host}</div>
            </div>

            <div className="chip-grid">
              {(evt.tags || []).map((t) => (
                <span key={t} className="chip" style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                  {t}
                </span>
              ))}
            </div>

            <button className="btn btn-primary" style={{ marginTop: 'auto' }} onClick={() => enterEvent(evt)}>
              <Video size={16} /> Join Face-to-Face Video Room
            </button>
          </div>
        ))}
      </div>

      {showHostModal && (
        <div className="modal-backdrop" onClick={() => setShowHostModal(false)}>
          <form className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()} onSubmit={handleCreateEvent}>
            <h3 style={{ fontSize: '1.4rem', marginBottom: 14 }}>Host a Live Video Dating Event</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label>Event Title</label>
                <input
                  placeholder="e.g. Sunday Brunch & Deep Talks Mixer"
                  value={newEventTitle}
                  onChange={(e) => setNewEventTitle(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Location Scope</label>
                <input
                  value={newEventScope}
                  onChange={(e) => setNewEventScope(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowHostModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Launch Event Now
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
