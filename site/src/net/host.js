import { DOWNED, reviveTime } from '../sim/combat.js';
import { playerHearMul } from '../sim/noise.js';
import { createWorld, stepWorldMulti, addPlayer, removePlayer, emptyInput, teamList, spawnNear } from '../sim/world.js';
import { sanitizeInput } from '../sim/player.js';
import { timeLeft, raidTime, raidEndAt, updateRaid } from '../sim/raid.js';
import { sameTeam, hasTeam } from '../sim/entity.js';
import { GAME_VERSION, SIM_HZ } from '../config.js';
import { WEAPONS } from '../data/items.js';
import { MAX_PLAYERS, VIEW_RANGE, EVENT_RANGE, HELLO_TIMEOUT, MAX_MSGS_PER_SEC, MSG_BURST, FLOOD_KICK, INPUT_IDLE, JOIN_MIN_LEFT, NEXT_RAID_DELAY, SILENT_KICK, LOBBY_AUTO_START, MAX_INFLIGHT, EVQ_MAX, cleanName, cleanCode, mergeInputs, holdInput, r3, THROW_CODES } from './protocol.js';
import { mapDef, cleanMapId, MAP_IDS } from '../data/maps.js';
import { ITEMS, RARITY } from '../data/items.js';
import { OPAQUE, OPAQUE_NO_BUSH } from '../sim/tiles.js';
import { lineClear, coverHides } from '../sim/visibility.js';
import { smokeBlocks } from '../sim/throwables.js';
import { zoneOf } from '../sim/zones.js';
import { VISION } from '../config.js';
import { TDROP_KINDS } from '../data/train.js';
import { zombiesLeft, ZM, DROP_KINDS, rollTime, TURRET, turretMaxHp, FLAME, fuelPct, turretLevel } from '../sim/zombies.js';
import { OT_MARKS, OT_ENDS, OT_STAFF } from '../data/overtime.js';
import { ENEMIES } from '../data/enemies.js';
import { SPECIAL_KINDS } from '../data/specials.js';
import { TRACER_CALS } from '../data/tracers.js';
import { lampFx } from '../sim/light.js';
import { HS_PHASES, DEP_KINDS, setHeistDiff } from '../sim/heist.js';
import { ALARM_WHY } from '../sim/stealth.js';
import { BAG_KINDS, CLASS_IDS, HOLD_KINDS, DEPLOYS } from '../data/heist.js';
import { TM, CAR_IDS, LOCO_UP_IDS, RAID_KINDS, TKINDS, TSPIKE, CABDOOR, WINX, TSPEC } from '../data/train.js';
import { cleanAff } from '../data/trainfaction.js';
import { leftBehind, inTrain, doorStation, emptyBoxIds } from '../sim/trainloot.js';
import { trainDay, daySend } from '../sim/trainsight.js';
import { trainBuy, trainSell } from '../sim/traintrade.js';
import { depotCar, depotLup, depotWinBr, depotTspec } from '../sim/traincars.js';
import { trainCraftItem, trainAffix } from '../sim/traincraft.js';
import { TMAT_KEYS } from '../data/trainmelee.js';
import { tmEncodeAct, tmEncodeHold, tmEncodeDown, tmEncodeFull } from '../sim/trainmelee.js';
import { passEncode, passEncodeList } from '../sim/trainpass.js';
import { publicRun, nextWorldRun, nextPeople, stationSeed, trainVote, trainPick, TRAIN_PHASES, REWARD_KINDS, personOf, uniqueName, keepSpot, placeAt, swapRec, trainIntroStart, trainIntroDone, trainIntroWait, setLoco, setFog, startRun, setBps } from '../sim/trainrun.js';
import { hasLoco, locoId, cleanLocos, cleanFog, cleanBps } from '../data/trainmeta.js';
import { TU_KINDS, TMOD, TAIM, TDROP, TBOLT, TRAP_KINDS } from '../data/train.js';
import { cleanStart, startCost } from '../data/train.js';
function carried(p) {
  return [...(p.weapons ?? []), p.melee, p.armor, p.helmet, p.backpack, ...(p.inv ?? [])].filter(Boolean);
}
function endRes(p) {
  return p?.result?.extracted ? 'x' : p?.dead || p?.result ? 'd' : '';
}
const ZSTATES = ['pre', 'active', 'break', 'over', 'calm'];
const RESET_COOLDOWN = 30;
const ZOMBIE_MAX_PLAYERS = 4;
function maxPlayers(world) {
  if (world.zm?.train) return TM.maxPlayers;
  return world.zm || world.hs ? ZOMBIE_MAX_PLAYERS : MAX_PLAYERS;
}
function joinLeft(world) {
  if (world.zm) return world.zm.over ? 0 : 99999;
  if (world.hs) return world.hs.over ? 0 : 99999;
  return timeLeft(world);
}
function modeOver(world) {
  return world.zm?.over ?? world.hs?.over ?? null;
}
const EVENT_RADIUS = { say: 26, zap: 30, zblast: 30, zchain: 40, throw: 12, land: 16, lunge: 16, bite: 16, smoke: 24, charge: 30, stun: 30, swing: 20, slash: 20, ignite: 30 };
export const ID_EVENTS = new Set(['tbed', 'tammoRack', 'tmcharged', 'tmtired', 'tmlost', 'tcraft', 'taffix', 'tbench', 'hsMask', 'hsEscort', 'hsWarn', 'hsCamCall', 'hsBag', 'hsUse', 'hsAmmo', 'zpts', 'zgun', 'zbuy', 'zperk', 'zammo', 'zpap', 'notice', 'reveal', 'pickup', 'equip', 'moved', 'useStart', 'healed', 'bleedStart', 'bleedStop', 'stimEnd', 'dryfire', 'repaired', 'extracted', 'alerted', 'reloaded', 'fracture', 'boneFixed', 'blinded', 'burnStart', 'extinguish']);
const ALL_DROPS = [...DROP_KINDS, ...TDROP_KINDS];
const DROP_SEND = TDROP.max + TBOLT.max;
export const GLOBAL_EVENTS = new Set(['powerOn', 'txtrap', 'tlure', 'tmodpick', 'tman', 'tmortar', 'tcrane', 'tcranedrop', 'ttide', 'tquarrel', 'tquarrelEnd', 'tallyhelp', 'tallybye', 'taff', 'tgift', 'tprank', 'ttroubleoff', 'tsteal', 'tnurse', 'tcarNew', 'tswap', 'tpassGone', 'traid', 'traidGone', 'tleg', 'tturretOff', 'tdev', 'tdevc', 'tdevfx', 'troof', 'trwd', 'tlup', 'tswitch', 'tseg', 'tpay', 'tdepot', 'tcar', 'twinup', 'twinbr', 'twinx', 'ttspec', 'tammoBoom', 'tboilup', 'tboiler', 'tboom', 'tfix', 'tmile', 'tvoteopen', 'tpassgo', 'tpasswait', 'tpasson', 'tpassoff', 'tpassdie', 'tpasslost', 'tpassheal', 'tintro', 'tscavenge', 'talarm', 'tlootgo', 'thorde', 'tevent', 'tbuy', 'tsell', 'tplan', 'tspike', 'tspikeBreak', 'tcabdoor', 'ttool', 'thorn', 'tvent', 'tvoted', 'treward', 'tpick', 'tgear', 'tfuelOut', 'twhistle', 'tdeposit', 'tleft', 'tbuild', 'tturretDry', 'hsOpDown', 'hsPick', 'hsLocker', 'hsFile', 'hsTrade', 'hsPager', 'hsPagerOk', 'hsCamDead', 'hsLoop', 'hsCode', 'hsAlarm', 'hsPhase', 'hsSecure', 'hsOpen', 'hsCard', 'hsCardDoor', 'hsBack', 'hsOver', 'hsJam', 'hsDrill', 'hsFix', 'hsDep', 'zpowerOff', 'extractOpen', 'extractClose', 'join', 'leave', 'downed', 'revived', 'zround', 'zroundEnd', 'zover', 'zdoor', 'zrespawn', 'zpower', 'zpickup', 'zgrab', 'zhook', 'zboss', 'zbossDown', 'ztrap', 'zotCast', 'zotLamp', 'zotRehire', 'zotEnd', 'zotCall']);
const POS_EVENTS = new Set(['tcaralarm', 'tclimb', 'tpsay', 'tloot', 'twinzap', 'zacidw', 'tpasscry', 'tpasshurt', 'tmswing', 'tmend', 'tmhit', 'tmwhiff', 'tmshove', 'tmpush', 'tmslam', 'tmburst', 'hsBody', 'hsDump', 'hsSubdue', 'hsTaseW', 'hsTase', 'hsCloak', 'hsKick', 'hsShield', 'hsTie', 'hsScream', 'hsSmash', 'hsGlass', 'hsSentry', 'hsThrow', 'hsDodge', 'hsEcm', 'hit', 'armorBreak', 'death', 'slash', 'swing', 'bulletEnd', 'generatorStart', 'lunge', 'bite', 'throw', 'land', 'smoke', 'charge', 'stun', 'barrierBreak', 'ignite', 'zboard', 'zbox', 'zdrop', 'zspit', 'zacid', 'zscream', 'zdog', 'zap', 'zblast', 'zchain', 'zleap', 'zturret', 'zturretEnd', 'zturretHit', 'zturretBreak', 'zturretFix', 'zturretUp', 'zvest', 'inject', 'zfuelOut', 'zflame', 'zhookW', 'zhookFly', 'zretreat', 'zjump', 'zsummon', 'zsplit', 'zslamW', 'zslam', 'zvanish', 'say', 'zotHit', 'zotPie', 'zotFine', 'tkick', 'tdebris', 'tsmash', 'troofDrop', 'tsplash']);
export class GameHost {
  constructor({ seed, code, name = '霧嵐林場', map = 'forest', mode = 'ffa', lobby = false, hostKey = null, squads = false, leader = false, snapEvery = 1 }) {
    this.code = code;
    this.snapEvery = Number.isInteger(snapEvery) && snapEvery >= 1 && snapEvery <= 6 ? snapEvery : 1;
    this.useLobby = lobby === true;
    this.squads = squads === true;
    this.leaderMode = leader === true || this.squads;
    this.teamSeq = 0;
    this.lastReset = -Infinity;
    this.hostKey = typeof hostKey === 'string' && hostKey.length >= 16 ? hostKey : null;
    this.ticks = 0;
    this.mode = mode === 'coop' || mapDef(cleanMapId(map)).zombies || mapDef(cleanMapId(map)).heist ? 'coop' : 'ffa';
    this.name = cleanName(name);
    this.mapMode = map === 'rotate' ? 'rotate' : cleanMapId(map);
    this.raidNo = 0;
    this.sessions = new Set();
    this.ended = false;
    this.newRaid(seed);
  }
  newRaid(seed) {
    this.raidNo++;
    this.seed = seed >>> 0;
    this.mapId = this.mapMode === 'rotate' ? MAP_IDS[(this.raidNo - 1) % MAP_IDS.length] : this.mapMode;
    this.world = createWorld(this.seed, null, { players: 0, map: this.mapId });
    this.world.coop = this.mode === 'coop' || Boolean(this.world.zm) || Boolean(this.world.hs);
    this.phase = this.useLobby ? 'lobby' : 'raid';
    this.autoT = 0;
    this.lobbyDirty = true;
    this.world.map.changes.length = 0;
    this.pristine = Uint8Array.from(this.world.map.block);
    this.world.events.length = 0;
    this.evBuf = [];
    this.tickets = new Map();
    this.mapBuf = new Set();
    for (const s of this.sessions ?? []) {
      s.evk = [];
      s.evq = [];
      s.mpq = new Set();
    }
  }
  connect(send, close) {
    const sess = { send, close, stage: 'hello', id: null, player: null, wait: 0, idle: 0, silent: 0, tokens: MSG_BURST, flood: 0, queue: [], last: emptyInput(), strikes: 0, msgs: 0, invSig: '', lootSig: '', badCode: false, sent: 0, got: 0, ackIn: -1, evk: [], evq: [], mpq: new Set() };
    this.sessions.add(sess);
    return sess;
  }
  hold(sess, events, mapIdx) {
    for (const e of events) {
      if (isMine(e, sess.id)) sess.evk.push(e);
      else if (!ID_EVENTS.has(e.type)) sess.evq.push(e);
    }
    if (sess.evk.length > EVQ_MAX) sess.evk.splice(0, sess.evk.length - EVQ_MAX);
    if (sess.evq.length > EVQ_MAX) sess.evq.splice(0, sess.evq.length - EVQ_MAX);
    for (const i of mapIdx) sess.mpq.add(i);
  }
  gotSnap(sess, a) {
    if (Number.isInteger(a) && a > sess.got && a <= sess.sent) sess.got = a;
  }
  strike(sess) {
    if (++sess.strikes >= 5) this.kick(sess);
  }
  kick(sess, text) {
    if (text) this.sendTo(sess, { t: 'x', text });
    this.disconnect(sess);
    sess.close();
  }
  sendTo(sess, msg) {
    try {
      sess.send(JSON.stringify(msg));
    } catch {
    }
  }
  message(sess, text) {
    if (!this.sessions.has(sess)) return;
    if (sess.tokens < 1) {
      if (++sess.flood > FLOOD_KICK) this.kick(sess, '訊息太多，已經斷線');
      return;
    }
    sess.tokens -= 1;
    let msg;
    try {
      msg = JSON.parse(text);
    } catch {
      return sess.stage === 'hello' ? this.kick(sess) : this.strike(sess);
    }
    if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return sess.stage === 'hello' ? this.kick(sess) : this.strike(sess);
    sess.silent = 0;
    if (sess.stage === 'hello') {
      if (msg.t === 'info') return this.info(sess, msg);
      if (msg.t !== 'hello') return this.kick(sess);
      return this.hello(sess, msg);
    }
    if (sess.stage === 'lobby') return this.lobbyMessage(sess, msg);
    if (sess.stage !== 'play') return;
    if (msg.t === 'in') {
      const inp = sanitizeInput(msg.i);
      if (Number.isInteger(msg.q) && msg.q >= 0) inp.q = msg.q;
      this.gotSnap(sess, msg.a);
      if (sess.queue.length >= 8) sess.queue[sess.queue.length - 1] = mergeInputs(sess.queue[sess.queue.length - 1], inp);
      else sess.queue.push(inp);
    } else if (msg.t === 'claim') {
      this.sendTo(sess, { t: 'ins', back: this.claimInsurance(sess) });
    } else if (msg.t === 'watch') {
      this.watch(sess, msg.dir);
    } else if (msg.t === 'gear' || msg.t === 'loco' || msg.t === 'fog' || msg.t === 'tstart' || msg.t === 'diff') {
    } else if (msg.t === 'p') {
      this.gotSnap(sess, msg.a);
    } else if (msg.t === 'vote') {
      if (this.world.zm?.train && sess.id !== null) trainVote(this.world, sess.id, msg.c);
    } else if (msg.t === 'intro') {
      if (this.world.zm?.train && sess.id !== null) trainIntroDone(this.world, sess.id);
    } else if (msg.t === 'pick') {
      if (this.world.zm?.train && sess.id !== null) trainPick(this.world, sess.id, msg.i);
    } else if (msg.t === 'buy') {
      if (this.world.zm?.train && sess.id !== null) trainBuy(this.world, sess.id, msg.i);
    } else if (msg.t === 'sell') {
      if (this.world.zm?.train && sess.id !== null) trainSell(this.world, sess.id, msg.k);
    } else if (msg.t === 'tspec') {
      if (this.world.zm?.train && sess.id !== null) depotTspec(this.world, sess.id, msg.k);
    } else if (msg.t === 'winbr') {
      if (this.world.zm?.train && sess.id !== null) depotWinBr(this.world, sess.id, msg.k);
    } else if (msg.t === 'lup') {
      if (this.world.zm?.train && sess.id !== null) depotLup(this.world, sess.id, msg.k);
    } else if (msg.t === 'car') {
      if (this.world.zm?.train && sess.id !== null) depotCar(this.world, sess.id, msg.k);
    } else if (msg.t === 'craft') {
      if (this.world.zm?.train && sess.id !== null) trainCraftItem(this.world, sess.id, msg.r);
    } else if (msg.t === 'affix') {
      if (this.world.zm?.train && sess.id !== null) trainAffix(this.world, sess.id, msg.k, msg.off === true);
    } else if (msg.t === 'bye') {
      this.disconnect(sess);
      sess.close();
    } else {
      this.strike(sess);
    }
  }
  info(sess, msg) {
    if (msg.v !== GAME_VERSION) return this.kick(sess, `版本不同：房主是 ${GAME_VERSION}`);
    if (cleanCode(msg.code) !== this.code) {
      sess.badCode = true;
      return this.kick(sess, '房號不對');
    }
    const players = [...this.sessions].filter((s) => s.stage === 'play' || s.stage === 'lobby').length;
    this.sendTo(sess, { t: 'i', name: this.name, left: r3(joinLeft(this.world)), total: this.world.zm || this.world.hs ? 0 : raidTime(this.world), zr: this.world.zm ? (this.world.zm.train ? this.world.zm.train.run.station + 1 : this.world.zm.round) : undefined, hw: this.world.hs ? this.world.hs.wave : undefined, players, max: maxPlayers(this.world), raid: this.raidNo, v: GAME_VERSION, map: this.mapId, mapName: mapDef(this.mapId).name, mode: this.mode, phase: this.phase });
    this.disconnect(sess);
    sess.close();
  }
  hello(sess, msg) {
    if (this.ended) return this.kick(sess, '這一局已經結束了');
    const theirs = typeof msg.v === 'string' ? msg.v.slice(0, 16) : '不明';
    if (msg.v !== GAME_VERSION) return this.kick(sess, `版本不同：房主是 ${GAME_VERSION}，你是 ${theirs}。請更新到同一個版本。`);
    if (cleanCode(msg.code) !== this.code) {
      sess.badCode = true;
      return this.kick(sess, '房號不對');
    }
    const playing = [...this.sessions].filter((s) => s.stage === 'play' || s.stage === 'lobby').length;
    if (playing >= maxPlayers(this.world)) return this.kick(sess, `房間滿了（最多 ${maxPlayers(this.world)} 人）`);
    const join = { name: cleanName(msg.name), loadout: msg.loadout ?? undefined, upgrades: msg.upgrades ?? undefined, heist: msg.heist ?? undefined, tal: msg.tal ?? undefined, locos: msg.locos ?? undefined, fogMax: msg.fogMax ?? undefined, ups: msg.ups ?? undefined, miles: msg.miles ?? undefined, bps: msg.bps ?? undefined };
    sess.isHost = this.hostKey !== null && msg.hostKey === this.hostKey;
    if (this.squads && this.phase !== 'lobby' && msg.rejoin !== undefined) return this.rejoin(sess, join, msg.rejoin);
    if (this.phase === 'lobby' || (this.squads && msg.squad === true)) {
      sess.stage = 'lobby';
      sess.join = join;
      sess.ready = false;
      sess.squad = this.phase !== 'lobby';
      this.lobbyDirty = true;
      return;
    }
    if (modeOver(this.world)) return this.kick(sess, `這一場結束了，${NEXT_RAID_DELAY} 秒後${this.useLobby ? '回到大廳' : '開始新的一場'}`);
    const left = timeLeft(this.world);
    if (left < JOIN_MIN_LEFT) return this.kick(sess, `這一局只剩 ${Math.ceil(left)} 秒，${Math.ceil(left + NEXT_RAID_DELAY)} 秒後${this.useLobby ? '回到大廳' : '開始新的一局'}`);
    this.spawn(sess, join);
  }
  rejoin(sess, join, key) {
    const t = typeof key === 'string' && /^[0-9a-f]{32}$/.test(key) ? this.tickets.get(key) : undefined;
    if (!t) return this.kick(sess, '回不了隊伍：這一局已經結束了，或不是這一局的隊伍');
    if (!this.world.byId.get(t.id)?.dead) return this.kick(sess, '回不了隊伍：只有死掉的人可以回去');
    const alive = this.world.players.filter((q) => q.team === t.team && !q.dead && !q.result);
    if (!alive.length) return this.kick(sess, '回不了隊伍：隊友都不在了（死掉或撤離了）');
    const left = timeLeft(this.world);
    if (left < JOIN_MIN_LEFT) return this.kick(sess, `這一局只剩 ${Math.ceil(left)} 秒，回不了隊伍`);
    this.tickets.delete(key);
    this.spawn(sess, join, t.team, alive.find((q) => !q.downed) ?? alive[0]);
  }
  spawn(sess, join, team = null, mate = null, trainRec = null, station = false) {
    if (this.world.zm?.train && !station) join = { ...join, name: uniqueName(this.world, join.name) };
    const p = addPlayer(this.world, { ...join, team, ...(mate ? { spawn: spawnNear(this.world, mate) } : {}), ...(trainRec ? { trainRec } : {}) });
    let rj;
    if (team !== null && this.squads) {
      rj = ticketKey();
      if (rj) this.tickets.set(rj, { team, id: p.id });
    }
    sess.join = null;
    sess.insTokens = new Set([...p.weapons, p.melee, p.armor, p.helmet, p.backpack, ...p.inv].filter((it) => it && it.ins).map((it) => it.ins));
    sess.stage = 'play';
    sess.id = p.id;
    sess.player = p;
    const map = this.world.map;
    const diff = [];
    for (let i = 0; i < map.block.length; i++) if (map.block[i] !== this.pristine[i]) diff.push([i, map.block[i]]);
    const T = this.world.zm?.train;
    const run = T ? { run: { ...publicRun(T.run), cars: T.lay.cars.map((c) => c.type), ...(T.lay.flatX ? {} : { lups: (publicRun(T.run).lups ?? []).filter((k) => k !== 'flatx') }) } } : {};
    this.sendTo(sess, { t: 'w', id: p.id, seed: this.seed, mapId: this.mapId, v: GAME_VERSION, tick: this.world.tick, time: r3(this.world.time), map: diff, coop: this.mode === 'coop', sq: p.team !== null ? 1 : 0, raid: this.raidNo, ...(rj ? { rj } : {}), ...run, ...(station ? { st: 1 } : {}) });
  }
  nextStation() {
    const old = this.world;
    const run = nextWorldRun(old);
    const wake = !run.drive;
    const left = [];
    const gone = nextPeople(old);
    this.seed = stationSeed(run);
    this.world = createWorld(this.seed, null, { players: 0, map: this.mapId, run });
    this.world.coop = true;
    this.world.map.changes.length = 0;
    this.pristine = Uint8Array.from(this.world.map.block);
    this.evBuf = [];
    this.mapBuf = new Set();
    for (const s of this.sessions) {
      s.evk = [];
      s.evq = [];
      s.mpq = new Set();
      s.seen = new Map();
      s.watch = null;
      s.invSig = '';
      s.lootSig = '';
      s.teSig = '';
      if (s.stage !== 'play' || !s.player) continue;
      const dropped = leftBehind(old, s.player);
      const rec = { ...swapRec(s.player, run), ...(dropped ? { dead: true } : {}) };
      const at = keepSpot(s.player, old);
      gone.delete(s.player.name);
      this.spawn(s, { name: s.player.name, tal: s.player.tal, ups: s.player.ups }, null, null, rec, true);
      placeAt(this.world, this.world.byId.get(s.id) ?? s.player, at);
      if (dropped) left.push(s.id);
    }
    this.world.events.length = 0;
    for (const id of left) this.world.events.push({ type: 'tleft', id });
    const lootOld = doorStation(old.zm.train);
    this.world.zm.train.gone = new Map([...gone].slice(-8).map(([n, g]) => [n, { ...g, at: null, wake: wake || g.wake === true, ...(lootOld && g.at && !inTrain(g.at, old) ? { dead: true } : {}) }]));
  }
  claimInsurance(sess) {
    const p = this.world.byId.get(sess.id) ?? sess.player;
    const back = [];
    if (!p || !p.dead || !sess.insTokens || !sess.insTokens.size) return back;
    const c = this.world.containers.find((k) => k.kind === 'corpse' && k.entityId === sess.id);
    if (p.corpse === undefined) {
      for (const it of carried(p)) if (it.ins && sess.insTokens.has(it.ins)) back.push(it.ins);
    } else if (c) {
      for (let i = c.items.length - 1; i >= 0; i--) {
        const it = c.items[i];
        if (!it || !it.ins || !sess.insTokens.has(it.ins)) continue;
        back.push(it.ins);
        c.items.splice(i, 1);
        if (i < c.revealed) c.revealed--;
      }
    }
    sess.insTokens.clear();
    return back;
  }
  watch(sess, dir) {
    const me = this.world.byId.get(sess.id) ?? sess.player;
    if (!me || !(me.dead || me.result)) return;
    const mates = hasTeam(this.world, me) && !this.world.coop;
    const list = this.world.players.filter((q) => q.id !== sess.id && !q.dead && !q.result && (!mates || sameTeam(this.world, me, q))).sort((a, b) => a.id - b.id);
    if (!list.length) {
      sess.watch = null;
      return;
    }
    const step = dir === -1 ? -1 : dir === 1 ? 1 : 0;
    const i = list.findIndex((q) => q.id === sess.watch);
    sess.watch = list[i < 0 ? 0 : (i + step + list.length) % list.length].id;
  }
  watched(sess, p) {
    if (sess.watch === undefined || sess.watch === null || !p || !(p.dead || p.result)) return null;
    let v = this.world.byId.get(sess.watch);
    if (!v || v.kind !== 'player' || v.dead || v.result) {
      this.watch(sess, 1);
      v = sess.watch !== null ? this.world.byId.get(sess.watch) : null;
    }
    return v ?? null;
  }
  lobbyMessage(sess, msg) {
    if (msg.t === 'ready') {
      sess.ready = msg.on === true;
      this.lobbyDirty = true;
    } else if (msg.t === 'start') {
      if (Array.isArray(msg.bps) && sess.join && this.phase === 'lobby') sess.join.bps = cleanBps(msg.bps);
      if (this.isLeader(sess) && this.canStart()) {
        if (this.phase === 'lobby') this.startRaid();
        else if (sess.squad) this.startSquad();
      }
    } else if (msg.t === 'loco') {
      if (Array.isArray(msg.locos) && sess.join && this.phase === 'lobby') sess.join.locos = cleanLocos(msg.locos);
      if (this.world.zm?.train && this.phase === 'lobby' && this.isLeader(sess) && hasLoco(sess.join?.locos, msg.id)) {
        this.loco = locoId(msg.id);
        this.lobbyDirty = true;
      }
    } else if (msg.t === 'tstart') {
      if (Number.isInteger(msg.miles) && sess.join && this.phase === 'lobby') sess.join.miles = Math.max(0, msg.miles);
      const o = cleanStart(msg.opt);
      if (this.world.zm?.train && this.phase === 'lobby' && this.isLeader(sess) && (!o || startCost(o) <= (Number.isInteger(sess.join?.miles) ? sess.join.miles : 0))) {
        this.startOpt = o;
        this.startBy = sess;
        this.lobbyDirty = true;
      }
    } else if (msg.t === 'fog') {
      if (Number.isInteger(msg.fogMax) && sess.join && this.phase === 'lobby') sess.join.fogMax = cleanFog(msg.fogMax);
      if (this.world.zm?.train && this.phase === 'lobby' && this.isLeader(sess) && Number.isInteger(msg.n) && msg.n >= 0 && msg.n <= cleanFog(sess.join?.fogMax)) {
        this.fog = cleanFog(msg.n);
        this.lobbyDirty = true;
      }
    } else if (msg.t === 'diff') {
      if (this.world.hs && this.phase === 'lobby' && this.isLeader(sess)) {
        setHeistDiff(this.world, msg.d);
        this.lobbyDirty = true;
      }
    } else if (msg.t === 'gear') {
      if (msg.loadout && typeof msg.loadout === 'object' && !Array.isArray(msg.loadout) && sess.join) sess.join.loadout = msg.loadout;
    } else if (msg.t === 'p') {
    } else if (msg.t === 'bye') {
      this.disconnect(sess);
      sess.close();
    } else {
      this.strike(sess);
    }
  }
  lobbySessions() {
    return [...this.sessions].filter((s) => s.stage === 'lobby');
  }
  allReady() {
    const lobby = this.lobbySessions();
    return lobby.length > 0 && lobby.every((s) => s.ready);
  }
  isLeader(sess) {
    return this.leaderMode ? this.lobbySessions()[0] === sess : sess.isHost === true;
  }
  trainStartOpt() {
    const lead = this.lobbySessions().find((s) => this.isLeader(s));
    return lead && this.startBy === lead && this.startOpt && startCost(this.startOpt) <= (Number.isInteger(lead.join?.miles) ? lead.join.miles : 0) ? this.startOpt : null;
  }
  rebuildStation(run) {
    this.world = createWorld(this.seed, null, { players: 0, map: this.mapId, run });
    this.world.coop = true;
    this.world.map.changes.length = 0;
    this.pristine = Uint8Array.from(this.world.map.block);
    this.world.events.length = 0;
    this.evBuf = [];
    this.mapBuf = new Set();
  }
  trainFog() {
    const lead = this.lobbySessions().find((s) => this.isLeader(s));
    return lead ? Math.min(cleanFog(this.fog), cleanFog(lead.join?.fogMax)) : 0;
  }
  trainLoco() {
    const lead = this.lobbySessions().find((s) => this.isLeader(s));
    return lead && hasLoco(lead.join?.locos, this.loco) ? locoId(this.loco) : 'steam';
  }
  squadLate() {
    return this.phase !== 'lobby' && (this.world.zm || this.world.hs ? Boolean(modeOver(this.world)) : timeLeft(this.world) < JOIN_MIN_LEFT);
  }
  minPlayers() {
    return this.world.zm?.train ? TM.minPlayers : 1;
  }
  canStart() {
    const lobby = this.lobbySessions();
    if (!lobby.length || this.squadLate()) return false;
    if (this.phase === 'lobby' && lobby.length < this.minPlayers()) return false;
    if (!this.leaderMode) return this.allReady();
    return lobby.every((s, i) => i === 0 || s.ready);
  }
  startSquad() {
    if (this.phase === 'lobby' || this.squadLate()) return;
    const team = ++this.teamSeq;
    for (const s of this.lobbySessions()) this.spawn(s, s.join, team);
    this.lobbyDirty = true;
  }
  roomInfo() {
    const world = this.world;
    const live = [...this.sessions].filter((s) => s.stage === 'play' || s.stage === 'lobby');
    return {
      id: this.mapId,
      left: r3(joinLeft(world)),
      total: world.zm || world.hs ? 0 : raidTime(world),
      zr: world.zm ? (world.zm.train ? world.zm.train.run.station + 1 : world.zm.round) : undefined,
      hw: world.hs ? world.hs.wave : undefined,
      hd: world.hs ? world.hs.diff : undefined,
      players: live.length,
      max: maxPlayers(world),
      phase: this.phase,
      lobby: this.lobbySessions().length,
      inside: world.players.filter((p) => !p.dead && !p.result).length,
      raid: this.raidNo,
    };
  }
  resetRaid() {
    if (this.world.zm || this.world.hs || this.useLobby) return '這裡不能重置時間';
    const alive = this.world.players.filter((p) => !p.dead && !p.result).length;
    if (alive) return `裡面還有 ${alive} 個人，沒人的時候才能重置`;
    const wait = Math.ceil(RESET_COOLDOWN - (this.ticks - this.lastReset) / SIM_HZ);
    if (wait > 0) return `剛重置過，${wait} 秒後才能再重置`;
    this.lastReset = this.ticks;
    for (const s of [...this.sessions]) {
      if (s.stage !== 'play') continue;
      this.sendTo(s, { t: 'end', reason: 'raid', ins: this.claimInsurance(s) });
      this.disconnect(s);
      s.close();
    }
    this.newRaid((this.seed * 1103515245 + 12345) >>> 0);
    return null;
  }
  startRaid() {
    if (this.phase !== 'lobby') return;
    this.phase = 'raid';
    this.autoT = 0;
    const train = Boolean(this.world.zm?.train);
    const lead = train ? this.lobbySessions().find((s) => this.isLeader(s)) : null;
    const opt = train ? this.trainStartOpt() : null;
    if (train) {
      if (opt) this.rebuildStation(startRun({ ...publicRun(this.world.zm.train.run) }, opt));
      setLoco(this.world, this.trainLoco());
      setFog(this.world, this.trainFog());
      setBps(this.world, lead?.join?.bps);
    }
    for (const s of this.lobbySessions()) this.spawn(s, s.join);
    if (opt && lead?.id !== null && lead?.id !== undefined) {
      this.world.events.push({ type: 'tpay', id: lead.id, n: startCost(opt), k: opt.k === 'add' ? 0 : 1, t: opt.k === 'add' ? CAR_IDS.indexOf(opt.id) : ['living', 'flat'].indexOf(opt.id) });
      this.startOpt = null;
    }
    if (this.world.zm?.train) trainIntroStart(this.world);
  }
  tickLobby() {
    const lobby = this.lobbySessions();
    const hostHere = lobby.some((s) => s.isHost);
    const auto = !this.leaderMode && !hostHere;
    if (auto && this.allReady()) {
      if (this.autoT <= 0) {
        this.autoT = LOBBY_AUTO_START;
        this.lobbyDirty = true;
      }
      const before = Math.ceil(this.autoT);
      this.autoT -= 1 / SIM_HZ;
      if (this.autoT <= 0) return this.startRaid();
      if (Math.ceil(this.autoT) !== before) this.lobbyDirty = true;
    } else if (this.autoT > 0) {
      this.autoT = 0;
      this.lobbyDirty = true;
    }
    if (!this.lobbyDirty && this.ticks % (SIM_HZ * 2) !== 0) return;
    this.lobbyDirty = false;
    const ready = this.canStart();
    const players = lobby.map((s, i) => ({ name: s.join.name, ready: this.leaderMode ? i === 0 || s.ready : s.ready, host: this.leaderMode ? i === 0 : s.isHost }));
    const squad = this.phase !== 'lobby';
    for (const s of lobby) {
      const lead = this.isLeader(s);
      this.sendTo(s, {
        t: 'lobby',
        players: players.map((q, i) => (lobby[i] === s ? { ...q, you: true } : q)),
        isHost: lead,
        canStart: lead && ready,
        auto,
        lead: this.leaderMode,
        squad,
        left: squad && !this.world.zm && !this.world.hs ? r3(timeLeft(this.world)) : 0,
        late: this.squadLate(),
        countdown: this.autoT > 0 ? Math.ceil(this.autoT) : 0,
        mode: this.mode,
        diff: this.world.hs ? this.world.hs.diff : undefined,
        loco: this.world.zm?.train ? this.trainLoco() : undefined,
        fog: this.world.zm?.train ? this.trainFog() : undefined,
        start: this.world.zm?.train ? this.trainStartOpt() : undefined,
        need: this.minPlayers() > 1 ? this.minPlayers() : undefined,
        map: this.mapId,
      });
    }
  }
  alive(sess) {
    sess.silent = 0;
  }
  disconnect(sess) {
    if (!this.sessions.has(sess)) return;
    this.sessions.delete(sess);
    if (sess.id !== null) removePlayer(this.world, sess.id);
    if (sess.stage === 'lobby') this.lobbyDirty = true;
    sess.stage = 'gone';
  }
  end(reason = 'host') {
    this.ended = true;
    for (const sess of [...this.sessions]) {
      this.sendTo(sess, { t: 'end', reason, ins: this.claimInsurance(sess) });
      this.disconnect(sess);
      sess.close();
    }
  }
  tick() {
    this.ticks++;
    const world = this.world;
    const inputs = new Map();
    for (const sess of this.sessions) {
      sess.tokens = Math.min(MSG_BURST, sess.tokens + MAX_MSGS_PER_SEC / SIM_HZ);
      if (this.ticks % SIM_HZ === 0) sess.flood = 0;
      if (sess.stage === 'hello' && ++sess.wait > HELLO_TIMEOUT * SIM_HZ) {
        this.kick(sess);
        continue;
      }
      if (sess.stage !== 'play' && sess.stage !== 'lobby') continue;
      if (++sess.silent > SILENT_KICK * SIM_HZ) {
        this.kick(sess, '太久沒有回應，已經斷線');
        continue;
      }
      if (sess.stage === 'lobby') continue;
      let inp;
      if (!sess.queue.length) inp = ++sess.idle > INPUT_IDLE * SIM_HZ ? emptyInput() : holdInput(sess.last);
      else {
        sess.idle = 0;
        inp = sess.queue.shift();
        while (sess.queue.length > 2) inp = mergeInputs(inp, sess.queue.shift());
        if (Number.isInteger(inp.q)) sess.ackIn = inp.q;
      }
      sess.last = inp;
      inputs.set(sess.id, inp);
    }
    if (this.phase === 'lobby') return this.tickLobby();
    if (this.useLobby && (world.zm || world.hs) && !world.players.length && ![...this.sessions].some((s) => s.stage === 'play')) {
      this.newRaid((this.seed * 1103515245 + 12345) >>> 0);
      return;
    }
    if (this.squads && !world.players.length) idleStep(world);
    else stepWorldMulti(world, inputs);
    if (world.zm?.train?.swap) return this.nextStation();
    if (this.squads) this.tickLobby();
    const endAt = world.zm ? (world.zm.overAt ?? Infinity) : world.hs ? (world.hs.overAt ?? Infinity) : raidEndAt(world);
    if (world.time >= endAt + NEXT_RAID_DELAY) {
      for (const s of [...this.sessions]) {
        if (s.stage !== 'play') continue;
        this.sendTo(s, { t: 'end', reason: 'raid', ins: this.claimInsurance(s), res: endRes(s.player) });
        this.disconnect(s);
        s.close();
      }
      this.newRaid((this.seed * 1103515245 + 12345) >>> 0);
      return;
    }
    const map = world.map;
    for (const e of world.events.splice(0)) this.evBuf.push(e);
    for (const i of map.changes.splice(0)) this.mapBuf.add(i);
    if (this.ticks % this.snapEvery !== 0) return;
    const events = this.evBuf.splice(0);
    const mapIdx = [...this.mapBuf];
    this.mapBuf.clear();
    for (const sess of this.sessions) {
      if (sess.stage !== 'play') continue;
      if (sess.got > 0 && sess.sent - sess.got >= MAX_INFLIGHT) {
        this.hold(sess, events, mapIdx);
        continue;
      }
      let evs = events;
      if (sess.evk.length || sess.evq.length) {
        evs = sess.evk.concat(events.filter((e) => isMine(e, sess.id)), sess.evq, events.filter((e) => !isMine(e, sess.id)));
        sess.evk = [];
        sess.evq = [];
      }
      let idx = mapIdx;
      if (sess.mpq.size) {
        for (const i of mapIdx) sess.mpq.add(i);
        idx = [...sess.mpq];
        sess.mpq.clear();
      }
      this.sendTo(sess, this.snapshot(sess, evs, idx.map((i) => [i, map.block[i]])));
    }
  }
  canShow(p, e) {
    const map = this.world.map;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d <= VISION.nearRadius + 0.5) return lineClear(map, OPAQUE_NO_BUSH, p.x, p.y, e.x, e.y);
    if (smokeBlocks(this.world, p.x, p.y, e.x, e.y)) return false;
    if (coverHides(map, p.x, p.y, e)) return false;
    if (lineClear(map, OPAQUE, p.x, p.y, e.x, e.y)) return true;
    const r = (e.radius ?? 0.34) * 0.9;
    const nx = (-(e.y - p.y) / d) * r;
    const ny = ((e.x - p.x) / d) * r;
    return lineClear(map, OPAQUE, p.x, p.y, e.x + nx, e.y + ny) || lineClear(map, OPAQUE, p.x, p.y, e.x - nx, e.y - ny);
  }
  teamSees(p, e) {
    if (!this.world.hs) return false;
    for (const q of this.world.players) if (q !== p && q !== e && !q.dead && !q.result && this.canShow(q, e)) return true;
    return false;
  }
  shownTo(sess, p, e) {
    const t = this.world.time;
    sess.seen ??= new Map();
    if ((e.marked && !e.dead) || this.canShow(p, e) || this.teamSees(p, e) || (this.day && daySend(this.world, p, e))) {
      sess.seen.set(e.id, t);
      return true;
    }
    const last = sess.seen.get(e.id);
    if (last === undefined) return false;
    if (t - last <= 0.2) return true;
    sess.seen.delete(e.id);
    return false;
  }
  redact(ev, p, shown) {
    if (!p) return ev;
    if (ev.type === 'hit' && ev.id !== p.id) {
      const { fromX, fromY, ...rest } = ev;
      return rest;
    }
    if (ev.type === 'noise' && ev.noise.sourceId !== p.id && !shown.has(ev.noise.sourceId)) {
      const n = ev.noise;
      const f = 0.5 + Math.hypot(n.x - p.x, n.y - p.y) * 0.08;
      return { type: 'noise', noise: { ...n, x: n.x + (Math.random() * 2 - 1) * f, y: n.y + (Math.random() * 2 - 1) * f, sourceId: -1 } };
    }
    if (ev.type === 'say' && !shown.has(ev.id)) {
      const f = 0.5 + Math.hypot(ev.x - p.x, ev.y - p.y) * 0.08;
      return { ...ev, id: -1, x: ev.x + (Math.random() * 2 - 1) * f, y: ev.y + (Math.random() * 2 - 1) * f };
    }
    if (ev.type === 'muzzle' && ev.id !== p.id && !shown.has(ev.id)) {
      const f = 0.5 + Math.hypot(ev.sx - p.x, ev.sy - p.y) * 0.08;
      const dx = (Math.random() * 2 - 1) * f;
      const dy = (Math.random() * 2 - 1) * f;
      return { ...ev, id: -1, sx: ev.sx + dx, sy: ev.sy + dy, x: ev.x + dx, y: ev.y + dy };
    }
    return ev;
  }
  snapshot(sess, events, mapChanges) {
    const world = this.world;
    const p = world.byId.get(sess.id) ?? sess.player ?? null;
    const v = this.watched(sess, p);
    const view = v ?? p;
    const cx = view ? view.x : 0;
    const cy = view ? view.y : 0;
    const vz = view ? zoneOf(world, cx, cy) : 0;
    const near = (x, y, r) => (Math.hypot(x - cx, y - cy) <= r && (!world.zoneGrid || zoneOf(world, x, y) === vz)) || Boolean(view && world.linked?.(view, x, y, r));
    this.day = trainDay(world);
    const ents = [];
    const shown = new Set();
    const blinded = view && view.blind && view.blind.t > 1;
    for (const e of world.entities) {
      if (e === p || (!near(e.x, e.y, VIEW_RANGE) && !(e.marked && !e.dead))) continue;
      if (blinded && !near(e.x, e.y, VISION.nearRadius)) continue;
      if (view && !this.shownTo(sess, view, e)) continue;
      shown.add(e.id);
      ents.push(encodeEntity(e, world.time));
    }
    if (sess.seen && sess.seen.size > 4096) sess.seen.clear();
    const bullets = [];
    for (const b of world.bullets) {
      if (!near(b.x, b.y, VIEW_RANGE)) continue;
      const back = Math.min(b.traveled, Math.hypot(b.x - b.px, b.y - b.py) * this.snapEvery);
      bullets.push([r3(b.x), r3(b.y), r3(b.x - b.dx * back), r3(b.y - b.dy * back), r3(b.dx), r3(b.dy), r3(b.traveled), WEAPONS[b.weapon]?.type === 'bow' ? 1 : 0, b.tier ?? 0, TRACER_CALS.indexOf(b.cal), b.quiet ? 1 : 0]);
    }
    const seeThrow = (g) => {
      if (!view || g.owner === view.id) return true;
      const d = Math.hypot(g.x - view.x, g.y - view.y);
      return lineClear(world.map, d <= VISION.nearRadius + 0.5 ? OPAQUE_NO_BUSH : OPAQUE, view.x, view.y, g.x, g.y);
    };
    const th = world.throwables.filter((g) => near(g.x, g.y, VIEW_RANGE) && seeThrow(g)).map((g) => [r3(g.x), r3(g.y), Math.max(0, THROW_CODES.indexOf(g.kind))]);
    const fi = (world.fires ?? []).filter((f) => near(f.x, f.y, VIEW_RANGE + f.radius)).map((f) => [r3(f.x), r3(f.y), r3(f.t), f.dur, f.radius]);
    const sm = world.smokes.filter((s) => near(s.x, s.y, VIEW_RANGE + 8)).map((s) => [r3(s.x), r3(s.y), r3(s.t), s.dur, s.radius]);
    const lz = [];
    for (const l of world.lasers ?? []) {
      if (lz.length >= 16) break;
      if (world.zoneGrid && zoneOf(world, l.x0, l.y0) !== vz) continue;
      if (segDist(cx, cy, l) > VIEW_RANGE) continue;
      const me = Boolean(view) && l.on === view.id;
      const hid = l.on >= 0 && !me && !shown.has(l.on);
      lz.push([r3(l.x0), r3(l.y0), r3(hid ? l.wx : l.x1), r3(hid ? l.wy : l.y1), me ? 1 : l.on >= 0 && !hid ? 2 : 0]);
    }
    const cons = [];
    for (const c of world.containers) {
      if ((c.kind !== 'pile' && c.kind !== 'corpse') || !near(c.x, c.y, VIEW_RANGE)) continue;
      const owner = c.entityId !== undefined ? world.byId.get(c.entityId) : null;
      const inst = owner ? (owner.slot === 2 ? owner.melee : owner.weapons[owner.slot]) : null;
      cons.push([c.id, c.kind, r3(c.x), r3(c.y), c.items.length, c.name ?? '', c.entityId ?? -1, inst && c.items.includes(inst) ? 1 : 0]);
    }
    const ev = [];
    for (const e of events) {
      if (e.type === 'ping') {
        if (p && (e.id === p.id || sameTeam(world, p, world.byId.get(e.id)))) ev.push(e);
        continue;
      }
      if ((e.type === 'downed' || e.type === 'revived') && !world.coop && !(p && (e.id === p.id || sameTeam(world, p, world.byId.get(e.id))))) continue;
      if (!relevant(e, p, near, shown)) continue;
      if (p && e.type === 'hit' && e.id !== p.id && e.by !== p.id && !shown.has(e.id)) continue;
      if (p && e.type === 'hit' && e.fire && e.id !== p.id && !shown.has(e.id)) continue;
      ev.push(this.redact(e, view, shown));
    }
    const snap = {
      t: 's',
      sn: ++sess.sent,
      k: world.tick,
      tm: r3(world.time),
      e: ents,
      b: bullets,
      c: cons,
      ev,
      rd: world.raid.extracts.map((s) => (s.enabled ? 1 : 0) | (s.open ? 2 : 0)),
      ga: r3(world.raid.generatorAt),
      pa: r3(world.raid.powerAt ?? -1),
      pu: world.raid.pullId ?? -1,
      pp: r3(world.raid.pull ?? 0),
      rc: r3(world.raid.clockAt ?? 0),
    };
    if (th.length) snap.th = th;
    if (sm.length) snap.sm = sm;
    if (fi.length) snap.fi = fi;
    if (lz.length) snap.lz = lz;
    if (mapChanges.length) snap.mp = mapChanges;
    if (p) snap.me = this.encodeMe(sess, p);
    if (p && hasTeam(this.world, p)) snap.team = teamList(this.world, p).map((o) => [o.id, o.name, o.color, Math.round(o.hp * 100), o.state]);
    if (p && hasTeam(this.world, p)) snap.mates = this.world.players.filter((o) => o !== p && !o.dead && sameTeam(this.world, p, o)).slice(0, 8).map((o) => [o.id, r3(o.x), r3(o.y), o.downed ? 1 : 0, r3(o.angle), mateLamp(o)]);
    if (v) snap.wv = [v.id, Math.ceil(v.hp), v.maxHp, v.name, v.downed ? 1 : 0];
    if (world.zm) snap.zm = encodeZombies(world);
    if (world.hs) snap.hs = encodeHeist(world);
    return snap;
  }
  encodeMe(sess, p) {
    const me = {
      ...encodeEntity(p, this.world.time),
      hp: r3(p.hp), mh: p.maxHp, st: r3(p.stamina), sx: p.staminaMax, pk: p.pocketBonus, sw: p.sewn ?? 0, sb: p.secureBonus, ex: p.exhausted, cr: p.crouching, sp: p.sprinting, am: p.aiming,
      sl: p.slot, rl: r3(p.reloadT), bl: p.bleeding, bm: r3(p.bloom), mv: Boolean(p.moving), fc: r3(p.fireCd),
      us: p.using ? { uid: p.using.uid, id: p.using.id, t: r3(p.using.t), total: p.using.total } : null,
      rg: p.regen ? 1 : 0, lt: p.looting, et: r3(p.extractT), ei: p.extractId, res: p.result,
      nz: r3(p.noise), vx: r3(p.vx), vy: r3(p.vy), bo: p.boost ? { t: r3(p.boost.t), f: p.boost.free ? 1 : 0, r: p.boost.regen ?? 1 } : null,
    };
    if (p.dead) me.dt = r3(p.deathTime);
    if (sess.ackIn >= 0) me.aq = sess.ackIn;
    if (this.world.zm?.train && p.tm) me.tmx = tmEncodeFull(p.tm, this.world.time);
    if (this.world.zm?.train && p.man !== undefined && p.man !== null) me.mn = 1;
    if (p.zslow > this.world.time) me.zs = r3(p.zslow - this.world.time);
    if ((p.sprintMul ?? 1) !== 1) me.sm = p.sprintMul;
    if ((p.staminaRegenMul ?? 1) !== 1) me.rm = p.staminaRegenMul;
    if ((p.staminaDelayMul ?? 1) !== 1) me.dm = p.staminaDelayMul;
    if (p.staminaDelay > 0) me.sd = r3(p.staminaDelay);
    if (p.tfin) me.tf = p.tfin;
    if ((p.tfin & 4) && this.world.zm?.train?.lootMap) {
      const te = emptyBoxIds(this.world);
      const tsig = te.join(',');
      if (tsig !== sess.teSig) {
        sess.teSig = tsig;
        me.te = te;
      }
    }
    const inv = { weapons: p.weapons, melee: p.melee, armor: p.armor, helmet: p.helmet, backpack: p.backpack, inv: p.inv, secure: p.secure ?? [] };
    const sig = JSON.stringify(inv);
    if (sig !== sess.invSig) {
      sess.invSig = sig;
      me.inv = inv;
    }
    const c = p.looting !== null ? this.world.containerById.get(p.looting) : null;
    if (c) {
      const lsig = JSON.stringify([c.id, c.items, c.revealed]);
      me.lk = { id: c.id, kind: c.kind, name: c.name ?? '', x: r3(c.x), y: r3(c.y), revealed: c.revealed, searchT: r3(c.searchT) };
      me.lk.count = c.items.length;
      const next = c.items[c.revealed];
      if (next) me.lk.need = RARITY[ITEMS[next.id].rarity].reveal;
      if (lsig !== sess.lootSig) {
        sess.lootSig = lsig;
        me.lk.items = c.items.slice(0, c.revealed);
      }
    } else {
      sess.lootSig = '';
    }
    const fr = (p.fracture?.leg ? 1 : 0) | (p.fracture?.arm ? 2 : 0);
    if (fr) me.fr = fr;
    if (p.blind && p.blind.t > 0) me.bd = [r3(p.blind.t), r3(p.blind.max)];
    if (p.burn) me.bn = r3(Math.max(0.05, p.burn.t));
    if (p.downed) me.dn = [r3(p.downed.t), r3(p.downed.revive)];
    if (p.stims?.length) me.fx = p.stims.slice(0, 12).map((s) => [s.id, r3(s.t)]);
    if (p.sides?.length) me.fs = p.sides.slice(0, 12).map((s) => [s.id, r3(s.t)]);
    if (p.reviving) me.rv = r3(Math.min(1, p.reviving.t / reviveTime(p)));
    if (this.world.hs) {
      me.ha = [r3(p.hsArmor ?? 0), p.hsArmorMax ?? 0];
      me.hd = p.hsDowns ?? 0;
      me.hk = CLASS_IDS.indexOf(p.hsClass);
      me.hdp = p.hsDep ? DEP_KINDS.indexOf(p.hsDep) : -1;
      me.hdn = p.hsDep ? p.hsDepN ?? 1 : 0;
      me.hdm = p.hsDownMax ?? 3;
      me.mk = p.hsMasked ? 1 : 0;
      if (p.hsMaskT > 0) me.mt = r3(p.hsMaskT);
      me.sn = r3(p.hsSeen ?? 0);
      me.hbb = p.hsBodyBags ?? 0;
      if (p.hsWarned) me.hw = 1;
      if (p.hsEscortT > 0) me.he = r3(p.hsEscortT);
      if (p.hsTased) me.tz = 1;
      me.hsv = p.hsSelfRev ?? 0;
      me.hsr = r3(p.hsSpread ?? 1);
      if (p.hsMods?.c4) me.hc4 = p.hsMods.c4;
      me.hb = p.hsBag ?? -1;
      if (p.hsHold) me.hh = [Math.max(0, HOLD_KINDS.indexOf(p.hsHold.kind)), r3(Math.min(1, p.hsHold.t / p.hsHold.need))];
      me.hv = r3(p.hsSpeed ?? 1);
      if (p.hsNoSprint) me.hn = 1;
    }
    if (this.world.zm) {
      me.zp = p.perks ?? [];
      me.za = p.zammoRound ?? -1;
      me.zt = p.zturret ?? 0;
      me.zb = p.otPies ?? 0;
    }
    return me;
  }
}
function encodeZombies(world) {
  const zm = world.zm;
  const box = zm.box ?? { spot: 0, away: 0, roll: null };
  const r = box.roll;
  const shown = r && r.t >= rollTime(r) ? (r.teddy ? '!' : r.weapon) : '';
  const ot = zm.ot;
  return {
    r: zm.round, s: ZSTATES.indexOf(zm.state), l: zombiesLeft(world), t: r3(Math.max(0, zm.timer)),
    b: [box.spot, r3(box.away), r ? r3(r.t) : -1, r ? r.owner : -1, shown, r ? r3(rollTime(r)) : 0],
    d: zm.doors.reduce((m, o, i) => m | (o ? 1 << i : 0), 0),
    pl: world.players.slice(0, 8).map((q) => [q.id, q.name, q.pts ?? 0, q.zkills ?? 0, q.dead ? 1 : q.downed ? 2 : 0]),
    ov: zm.over ? (zm.over.won ? 1 : 0) : -1,
    pw: zm.power ? 1 : 0,
    dk: zm.dark ?? 0,
    pu: [r3(zm.insta), r3(zm.double)],
    dg: zm.dogs ? 1 : 0,
    sk: zm.sp ? SPECIAL_KINDS.indexOf(zm.sp) : -1,
    ht: zm.sp === 'horde' ? r3(zm.hordeT) : 0,
    dr: zm.drops.slice(-DROP_SEND).map((d) => [ALL_DROPS.indexOf(d.kind), r3(d.x), r3(d.y), r3(d.t)]),
    sp: zm.spits.slice(0, 32).map((s) => [r3(s.x), r3(s.y), s.fire ? 1 : 0]),
    ac: zm.acids.slice(0, 32).map((a) => [r3(a.x), r3(a.y), r3(a.t), a.dur, a.r, a.lcd ? 1 : a.gas ? 2 : 0]),
    tu: zm.turrets.slice(0, 8).map((k) => [k.id, r3(k.x), r3(k.y), r3(k.angle), Math.round((Math.max(0, k.hp) / turretMaxHp(k)) * 100), k.owner, k.broken ? 1 : 0, Math.max(0, TU_KINDS.indexOf(k.kind)), k.kind === 'flame' ? fuelPct(k) : 0, k.firing ? 1 : 0, turretLevel(k), k.slot ?? 0, k.off ? 1 : 0, k.mod ? TMOD.kinds.indexOf(k.mod) + 1 : 0, k.modPick ?? 0, TAIM.kinds.indexOf(k.aim ?? 'auto')]),
    tr: zm.traps.map((t) => [r3(t.left), r3(t.coolLeft)]),
    bs: zm.bossBar ? [zm.bossBar.type, Math.ceil(zm.bossBar.hp), zm.bossBar.max, r3(zm.bossBar.x), r3(zm.bossBar.y), zm.bossBar.hidden ? 1 : 0] : null,
    ot: ot ? [r3(ot.t), ot.phase, r3(ot.ff), r3(ot.glare), ot.end ? OT_ENDS.indexOf(ot.end) + 1 : 0, ot.called ?? 0] : null,
    os: ot ? world.entities.filter((e) => e.ot && e.type !== 'aiwang' && !e.dead && !e.despawn).slice(0, 8).map((e) => [OT_STAFF.indexOf(e.type), otPct(e)]) : null,
    om: ot ? ot.marks.slice(0, 48).map((m) => [OT_MARKS.indexOf(m.k), r3(m.x), r3(m.y), r3(m.x2), r3(m.y2), r3(m.r), r3(m.t), r3(m.dur), r3(m.w)]) : null,
    op: ot ? ot.pies.slice(0, 16).map((q) => [r3(q.x), r3(q.y)]) : null,
    ol: ot && ot.lamp ? [r3(ot.lamp.x), r3(ot.lamp.y), ot.lamp.cx, ot.lamp.cy] : null,
    tn: zm.train ? [zm.train.wave, zm.train.waves, zm.train.wood, TRAIN_PHASES.indexOf(zm.train.phase), Math.round(zm.train.run.fuel * 10) / 10, zm.train.run.mist, r3(zm.train.timer), Object.entries(zm.train.votes).slice(0, 8).map(([id, c]) => [Number(id), c]), zm.train.next ?? -1,
      Object.entries(zm.train.rewards ?? {}).slice(0, 8).map(([id, r]) => [Number(id), r.dead ? 1 : 0, r.bandage ? 1 : 0, r.pick ?? -1, r.opts.map((o) => [REWARD_KINDS.indexOf(o.k), o.n])]),
      zm.train.drive ? [zm.train.drive.gear, r3(zm.train.drive.done), zm.train.drive.crawl ? 1 : 0, r3(zm.train.drive.halt ?? 0), zm.train.drive.evc ?? -1, zm.train.drive.evOpen ? 1 : 0] : null,
      zm.train.loot ? [r3(zm.train.loot.left), zm.train.loot.whistled ? 1 : 0, zm.train.loot.horde ? 1 : 0, zm.train.loot.waiting ?? 0, zm.train.loot.started ? 1 : 0, zm.train.loot.alarm ? 1 : 0, zm.train.loot.voteOpen ? 1 : 0] : null,
      [zm.train.run.parts ?? 0, zm.train.run.tammo ?? 0, zm.turrets.find((k) => k.train && !k.slot)?.ammo ?? 0, zm.train.won?.parts ?? 0, zm.train.won?.tammo ?? 0, zm.turrets.find((k) => k.train && k.slot === 1)?.ammo ?? 0, zm.train.run.steel ?? 0, zm.turrets.find((k) => k.train && k.slot === 2)?.ammo ?? 0, zm.turrets.find((k) => k.train && k.slot === 3)?.ammo ?? 0, zm.train.run.shells ?? 0, zm.turrets.find((k) => k.train && k.slot === 4)?.ammo ?? 0],
      zm.train.shop ? zm.train.shop.map((s) => s.left) : null,
      zm.train.event ? [zm.train.event.e, zm.train.event.c ?? -1, zm.train.event.r ?? -1, ...(zm.train.event.pick ? [zm.train.event.pick] : [])] : null,
      [TMAT_KEYS.map((k) => zm.train.run.mats?.[k] ?? 0), zm.train.won?.mats ?? 0],
      zm.train.intro ? trainIntroWait(world).slice(0, 8) : null,
      passEncodeList(world),
      Math.round(zm.train.run.boiler ?? 0),
      [zm.train.run.boilerUp ?? 0, (zm.train.run.winLv ?? []).slice(0, 24), (zm.train.run.winX ?? []).slice(0, 24), WINX.kinds.indexOf(zm.train.run.winBr), TSPEC.kinds.indexOf(zm.train.run.tspec)],
      (zm.train.run.cars ?? []).map((t) => CAR_IDS.indexOf(t)),
      (zm.train.run.evs ?? []).slice(0, 32),
      [zm.train.run.seg ?? 1, zm.train.run.col, zm.train.run.node, zm.train.run.path.slice(0, 16)],
      (zm.train.run.lups ?? []).map((u) => LOCO_UP_IDS.indexOf(u)),
      zm.train.rwd ? (zm.train.rwd.open ? 1 : 0) : -1,
      zm.train.raid ? [RAID_KINDS.indexOf(zm.train.raid.k), zm.train.raid.left ?? 0, zm.train.raid.n ?? 0, zm.train.raid.on ? 1 : 0, zm.train.raid.mix ? 1 : 0, zm.train.exit ? 1 : 0] : null,
      (zm.train.plan ?? []).slice(0, 5).map((k) => Math.max(0, TKINDS.indexOf(k))),
      (zm.train.run.spikes ?? []).slice(0, 24).map((v) => Math.round((Math.max(0, v) / TSPIKE.hp) * 100)),
      [r3(Math.max(0, (zm.train.hornAt ?? 0) - world.time)), r3(Math.max(0, (zm.train.ventAt ?? 0) - world.time))],
      Math.round((Math.max(0, zm.train.run.cabDoor ?? 0) / CABDOOR.hp) * 100),
      (zm.train.run.ntraps ?? []).slice(0, 12).map((k) => [Math.round(k.x * 10), Math.round(k.y * 10), k.n]),
      (zm.train.brace ?? []).slice(0, 32),
      cleanAff(zm.train.run.aff),
      [zm.train.tide?.level ?? 0, zm.train.crane?.used ? 1 : 0],
      (zm.train.run.xtraps ?? []).slice(0, 24).map((k) => [TRAP_KINDS.indexOf(k.k), Math.round(k.x * 10), Math.round(k.y * 10), Math.round(k.n * 10)]),
      (zm.train.run.wires ?? []).slice(0, 24)] : null,
  };
}
function encodeHeist(world) {
  const hs = world.hs;
  return {
    ph: HS_PHASES.indexOf(hs.phase), t: r3(Math.max(0, hs.timer)), w: hs.wave, al: hs.alarm ? 1 : 0,
    dr: hs.drills.map((d) => [d.placed ? 1 : 0, d.done ? 1 : 0, d.jam ? 1 : 0, r3(d.t), r3(d.need)]),
    cd: hs.card ? (hs.card.taken ? 1 : 0) : -1,
    hc: hs.hasCard ? 1 : 0,
    bg: hs.bags.slice(0, 64).map((b) => [b.id, BAG_KINDS.indexOf(b.kind), r3(b.x), r3(b.y), b.carrier ?? -1, b.fly > 0 ? 1 : 0]),
    sc: BAG_KINDS.map((k) => hs.secured[k] ?? 0),
    dp: hs.deps.slice(0, 16).map((k) => [k.id, DEP_KINDS.indexOf(k.kind), k.owner, r3(k.x), r3(k.y), k.kind === 'sentry' ? k.ammo : k.uses, r3(k.angle), r3(Math.max(0, k.t)), k.max ?? 0, r3(k.radius ?? 0), k.kind === 'sentry' ? r3(Math.max(0, k.hp ?? 0) / (k.hpMax || DEPLOYS.sentry.hp)) : 1, k.broken ? 1 : 0]),
    pk: hs.pickups.slice(0, 32).map((k) => [r3(k.x), r3(k.y), k.item ? 1 : 0]),
    es: r3(hs.escapeT),
    ov: hs.over ? [hs.over.won ? 1 : 0, hs.over.pay, hs.over.bags] : null,
    pg: (hs.pagers ?? []).slice(0, 8).map((g) => [r3(g.x), r3(g.y), r3(Math.max(0, g.t))]),
    cm: (hs.cams ?? []).map((c) => [r3(c.angle), c.dead ? 1 : 0, r3(c.detect)]),
    lp: hs.looped ? 1 : 0,
    od: hs.opDown ? 1 : 0,
    kc: hs.code ? 1 : 0,
    ck: hs.civKilled ?? 0,
    wy: Math.max(0, ALARM_WHY.indexOf(hs.why ?? '')),
    df: hs.diff ?? 0,
    hg: hs.hostages ?? 0,
    cu: hs.custody ?? 0,
    fk: hs.fileKnown ? 1 : 0,
  };
}
function otPct(e) {
  return Math.max(0, Math.min(100, Math.round((Math.max(0, e.hp) / Math.max(1, e.maxHp)) * 100)));
}
function segDist(px, py, l) {
  const dx = l.x1 - l.x0;
  const dy = l.y1 - l.y0;
  const t = Math.max(0, Math.min(1, ((px - l.x0) * dx + (py - l.y0) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(l.x0 + dx * t - px, l.y0 + dy * t - py);
}
export function encodeEntity(e, now = 0) {
  const inst = e.slot === 2 ? e.melee : e.weapons[e.slot];
  const o = { i: e.id, k: e.kind === 'npc' ? 'n' : 'p', x: r3(e.x), y: r3(e.y), a: r3(e.angle) };
  if (inst) o.w = inst.id;
  if (e.slot === 2) o.m = 1;
  if (e.swing) o.sw = [e.swing.weapon, r3(e.swing.t)];
  if (e.tm) {
    if (e.tm.act) o.tm = tmEncodeAct(e.tm.act);
    if (e.tm.hold) o.th = tmEncodeHold(e.tm.hold, e.tm.swingDir);
  }
  if (e.tmDown && !e.dead) o.zd = tmEncodeDown(e, now);
  if (e.tmZap > now && !e.dead) o.zp = 1;
  if ((e.burn || e.aflame) && !e.dead) o.bn = 1;
  if (e.dead) {
    o.d = 1;
    o.da = r3(e.deathAngle);
    if (e.gibbed) o.g = 1;
    if (e.corpse) o.c = e.corpse;
    if (e.bagged) o.bb = 1;
  }
  if (e.kind === 'npc') {
    if (e.state === 'combat' || e.state === 'chase' || e.state === 'hunt' || e.state === 'relocate' || e.state === 'hold') o.s = 'c';
    else if (e.state === 'investigate' || e.state === 'search' || e.awareness > 0.35) o.s = 'q';
    if (e.type && e.type !== 'scav') o.t = e.type;
    if (e.tpass) o.tp = passEncode(e);
    if (e.tally) o.ta = e.tally.f;
    if (e.marked) o.tg = 1;
    if (e.bite || e.tbite || e.bbite) o.bt = r3((e.bite ?? e.tbite ?? e.bbite).t);
    if (e.charge) o.cs = { windup: 1, run: 2, stun: 3 }[e.charge.phase] ?? 4;
    if (e.spitW) o.sp = 1;
    if (e.leapS) o.lp = e.leapS.phase === 'windup' ? 1 : e.leapS.phase === 'air' ? 2 : 3;
    if (e.grab || e.grabW) o.gb = 1;
    if (e.cloaked) o.ck = 1;
    if (e.vest === 0) o.vo = 1;
    if (e.hook) o.hk = e.hook.phase === 'windup' ? [1] : e.hook.phase === 'fly' ? [2, r3(e.hook.x), r3(e.hook.y)] : [3, e.hook.id];
    if (e.slamW) o.sl = r3(Math.min(1, e.slamW.t / (ENEMIES[e.type]?.slam?.windup ?? 1)));
    if (e.vanish > 0) o.vn = 1;
    if (e.otSkill && !e.otSkill.done) o.os = 1;
    if (e.ot && !e.dead) o.oh = otPct(e);
    if (e.tied && !e.civ) o.td = 1;
    if (e.state === 'escort') o.es = 1;
    if (e.civ) {
      if (e.civState === 'tied') o.td = 1;
      else if (e.civState === 'down') o.td = 2;
      if (e.manager) o.mg = 1;
    }
    if (e.tase) o.tz = [e.tase.id, e.tase.phase === 'zap' ? 2 : 1];
  } else {
    o.nm = e.name;
    if (e.crouching) o.cr = 1;
    if (e.downed) o.dn = 1;
    o.cl = e.color ?? 0;
    if (e.pinned) o.pn = 1;
    if (e.hooked) o.hd = 1;
    if (e.hsMasked) o.mk = 1;
  }
  return o;
}
function ticketKey() {
  if (!globalThis.crypto?.getRandomValues) return null;
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}
function mateLamp(o) {
  const l = lampFx(o);
  return l ? [r3(l.view), r3(l.cone)] : 0;
}
function idleStep(world) {
  world.tick++;
  world.time += 1 / SIM_HZ;
  updateRaid(world, 1 / SIM_HZ);
  world.events.length = 0;
  world.noises.length = 0;
}
function isMine(ev, id) {
  return GLOBAL_EVENTS.has(ev.type) || ev.type === 'ping' || (id !== null && (ev.id === id || ev.by === id));
}
function relevant(ev, p, near, shown) {
  if (GLOBAL_EVENTS.has(ev.type)) return true;
  if (!p) return false;
  if (ID_EVENTS.has(ev.type)) return ev.id === p.id;
  if (ev.type === 'noise') return ev.noise.sourceId !== p.id ? near(ev.noise.x, ev.noise.y, ev.noise.radius * playerHearMul(ev.noise.kind)) : !ev.noise.echo;
  if (ev.type === 'muzzle') {
    if (ev.id === p.id || (shown && shown.has(ev.id))) return true;
    const r = Number.isFinite(ev.noise) && ev.noise > 0 ? ev.noise : 90;
    return near(ev.sx, ev.sy, r * playerHearMul('gun') + 1);
  }
  if (ev.type === 'explode') return near(ev.x, ev.y, 110);
  if (ev.type === 'flash') return near(ev.x, ev.y, 70);
  if (POS_EVENTS.has(ev.type)) return ev.id === p.id || ev.by === p.id || near(ev.x, ev.y, EVENT_RADIUS[ev.type] ?? EVENT_RANGE);
  return false;
}
