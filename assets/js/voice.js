// เปิดไมค์คุยกันในห้อง: คนที่เปิดไมค์โทรหาเพื่อนทุกคนในห้องโดยตรง (WebRTC ทางเดียวต่อหนึ่งสาย) เสียงไม่ผ่านเซิร์ฟเวอร์ของเรา
import { toast } from './ui.js';

const TALK = 0.02, STEP = 150;
let room = null, lobby = null, peer = null, stream = null, want = false, asking = false, held = '', deaf = false, paint = () => {}, timer = null, meter = null, tapNote = false;
const outs = new Map(), ins = new Map(); // peer id → สายออก / {call, audio}
const quiet = new Set(), heard = new Map(); // คนที่ปิดเสียงเฉพาะเครื่องเรา / เวลาที่ได้ยินเสียงล่าสุด

export const onVoice = fn => { paint = fn; };
export const voice = {
  get on() { return want; },
  get held() { return want ? held : ''; },
  get deaf() { return deaf; },
  isQuiet: id => quiet.has(id),
  talking: id => Date.now() - (heard.get(id) || 0) < 450,
};

// พูดค่อยลงเมื่อเงียบ และคุมขนาดเสียง เพื่อให้ห้องใหญ่ไม่กินเน็ต
const thrifty = sdp => sdp.replace(/(a=fmtp:\d+ [^\r\n]*useinbandfec=1)/g, '$1;usedtx=1;maxaveragebitrate=28000');
const byPeer = id => lobby?.members.find(m => m.peer === id);
const track = () => stream?.getAudioTracks()[0] || null;
const swap = call => call.peerConnection?.getSenders().find(s => !s.track || s.track.kind === 'audio')?.replaceTrack(track()).catch(() => {});

/** เรียกทุกครั้งที่สถานะห้องเปลี่ยน: ต่อสายกับคนใหม่ ตัดสายคนที่ออก */
export function syncVoice(r, l) {
  room = r;
  lobby = l;
  const now = r?.net?.peer || null;
  if (now !== peer) { hangUp(); peer = now; peer?.on('call', answer); }
  const me = l.members.find(m => m.id === l.you);
  if (want && me && !me.mic) room.mic(true); // เน็ตหลุดแล้วกลับมา
  dial();
  mix();
  tick();
  paint();
}
function dial() {
  if (!lobby || !peer || peer.destroyed) return;
  for (const [id, c] of outs) if (!byPeer(id)) { outs.delete(id); c.close(); }
  for (const [id, x] of ins) if (!byPeer(id)) { ins.delete(id); x.call.close(); x.audio.srcObject = null; }
  if (!stream || !lobby.members.find(m => m.id === lobby.you)?.mic) return;
  for (const m of lobby.members) {
    if (!m.peer || m.id === lobby.you || outs.has(m.peer)) continue;
    const c = peer.call(m.peer, stream, { sdpTransform: thrifty });
    if (!c) continue;
    const id = m.peer, gone = () => { if (outs.get(id) === c) { outs.delete(id); setTimeout(dial, 3000); } };
    outs.set(id, c);
    c.on('close', gone);
    c.on('error', gone);
  }
}
function answer(call) {
  const id = call.peer;
  const gone = () => { const x = ins.get(id); if (x?.call === call) { ins.delete(id); x.audio.srcObject = null; paint(); } };
  call.on('stream', s => {
    const old = ins.get(id);
    if (old?.call === call) return;
    if (old) { old.call.close(); old.audio.srcObject = null; }
    const audio = new Audio();
    audio.autoplay = true;
    audio.setAttribute('playsinline', '');
    audio.srcObject = s;
    ins.set(id, { call, audio });
    mix();
    tick();
    play(audio);
  });
  call.on('close', gone);
  call.on('error', gone);
  call.answer(undefined, { sdpTransform: thrifty });
}
/** เบราว์เซอร์บางตัวไม่ยอมเล่นเสียงจนกว่าจะแตะหน้าจอสักครั้ง */
function play(audio) {
  audio.play().catch(() => {
    if (!tapNote) toast('มีเพื่อนเปิดไมค์ แตะหน้าจอหนึ่งครั้งเพื่อฟัง');
    tapNote = true;
  });
}
addEventListener('pointerdown', () => { if (!tapNote) return; tapNote = false; for (const x of ins.values()) x.audio.play().catch(() => {}); });

function mix() {
  for (const [id, x] of ins) { const m = byPeer(id); x.audio.muted = deaf || !m?.mic || quiet.has(m.id); }
}

// ---------- ไมค์ของเรา ----------
export async function setMic(on) {
  if (!on) {
    want = false;
    stream?.getTracks().forEach(t => t.stop());
    stream = meter = null;
    outs.forEach(swap);
    room?.mic(false);
    return paint();
  }
  if (want || asking) return;
  if (!navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) return toast('เบราว์เซอร์นี้ใช้ไมค์ไม่ได้ ลองเปิดลิงก์ใน Chrome หรือ Safari', true);
  asking = true;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    if (!room?.net) return s.getTracks().forEach(t => t.stop()); // ออกจากห้องไปก่อนกดอนุญาต
    stream = s;
    want = true;
    track().onended = () => { if (stream === s) { setMic(false); toast('ไมค์ถูกถอดหรือถูกปิดจากเครื่อง', true); } };
    holdMic(held);
    outs.forEach(swap);
    listen(s);
    room.mic(true);
    dial();
    tick();
    if (held) toast(held);
  } catch (e) {
    toast({
      NotAllowedError: 'เบราว์เซอร์ยังไม่อนุญาตให้ใช้ไมค์ กดไอคอนข้างแถบที่อยู่เว็บแล้วเลือกอนุญาต',
      NotFoundError: 'ไม่พบไมโครโฟนในเครื่องนี้',
      NotReadableError: 'ไมค์กำลังถูกโปรแกรมอื่นใช้อยู่',
    }[e.name] || 'เปิดไมค์ไม่สำเร็จ ลองอีกครั้ง', true);
  } finally { asking = false; paint(); }
}
/** พักไมค์ชั่วคราวตามกติกาเกม (เช่น กลางคืนในแวร์วูฟ) โดยไม่ต้องขอสิทธิ์ใหม่ */
export function holdMic(why) {
  const was = held;
  held = why || '';
  if (track()) track().enabled = !held;
  if (want && !was !== !held) { toast(held || 'เปิดไมค์ให้แล้ว พูดได้เลย'); }
  if (was !== held) paint();
}
/** เจ้าของห้องปิดไมค์ให้ หรือห้องมีคนเปิดไมค์เต็มแล้ว */
export function micOff(why) { if (want) setMic(false); if (why) toast(why, true); }

export function toggleDeaf() { deaf = !deaf; mix(); paint(); }
export function toggleQuiet(id) { if (!quiet.delete(id)) quiet.add(id); mix(); paint(); }

function hangUp() {
  for (const c of outs.values()) c.close();
  for (const x of ins.values()) { x.call.close(); x.audio.srcObject = null; }
  outs.clear();
  ins.clear();
}
export function leaveVoice() {
  want = false;
  held = '';
  stream?.getTracks().forEach(t => t.stop());
  stream = meter = peer = room = lobby = null;
  hangUp();
  quiet.clear();
  heard.clear();
  paint();
}

// ---------- ใครกำลังพูด ----------
let ac;
function listen(s) {
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    const node = ac.createAnalyser();
    node.fftSize = 512;
    ac.createMediaStreamSource(s).connect(node);
    meter = { node, buf: new Uint8Array(512) };
  } catch { meter = null; }
}
function myLevel() {
  if (!meter || held) return 0;
  meter.node.getByteTimeDomainData(meter.buf);
  let sum = 0;
  for (const x of meter.buf) sum += (x - 128) ** 2;
  return Math.sqrt(sum / meter.buf.length) / 128;
}
function tick() {
  timer ??= setInterval(() => {
    if (!want && !ins.size) { clearInterval(timer); timer = null; heard.clear(); return paint(); }
    const now = Date.now();
    if (want && myLevel() > TALK) heard.set(lobby?.you, now);
    for (const [id, x] of ins) {
      const src = x.call.peerConnection?.getReceivers()[0]?.getSynchronizationSources?.()[0], m = byPeer(id);
      if (src && m?.mic && src.timestamp !== x.at && src.audioLevel > TALK) heard.set(m.id, now);
      x.at = src?.timestamp;
    }
    paint(true);
  }, STEP);
}
/** สำหรับทดสอบ: จำนวนสายที่ต่ออยู่ */
export const voiceStats = () => ({ out: outs.size, in: ins.size, live: [...ins.values()].filter(x => x.call.peerConnection?.connectionState === 'connected').length, play: [...ins.values()].filter(x => !x.audio.paused && !x.audio.muted).length });
