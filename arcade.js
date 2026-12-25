/* Chaos Arcade profile + Chaos Coins: saved in this browser (localStorage), shared by every page on the same site. */
(function () {
  var KEY = 'chaosArcadeProfile_v1';
  var CAT = {
    theme: {
      default: { n: 'Classic', p: 0 }, neon: { n: 'Neon Night', p: 40 }, sunset: { n: 'Sunset', p: 40 },
      forest: { n: 'Forest', p: 40 }, space: { n: 'Deep Space', p: 60 }, candy: { n: 'Candy Pop', p: 60 },
      midnight: { n: 'Midnight', p: 65 }, aurora: { n: 'Aurora', p: 85 },
      royal: { n: 'Royal Gold', p: 90 }, ember: { n: 'Ember Glow', p: 75 },
      winter: { n: 'Winterfest', p: 0, ex: true },
      candycane: { n: 'Candy Cane Kingdom', p: 90 }, evergreen: { n: 'Evergreen Kingdom', p: 95 }, gingerbread: { n: 'Gingerbread Village', p: 95 }
    },
    frame: {
      none: { n: 'No frame', p: 0 }, gold: { n: 'Gold ring', p: 30 }, ice: { n: 'Ice', p: 40 },
      fire: { n: 'Fire', p: 60 }, rainbow: { n: 'Rainbow', p: 80 },
      frost: { n: 'Frost', p: 65 }, starlight: { n: 'Starlight', p: 85 }, candycane: { n: 'Candy Cane', p: 80 }, holly: { n: 'Holly', p: 85 }, santa: { n: 'Santa’s Helper', p: 90 }, snowglobe: { n: 'Snowglobe', p: 95 }
    },
    color: {
      default: { n: 'Default', p: 0 }, gold: { n: 'Gold', p: 25 }, pink: { n: 'Pink', p: 25 },
      cyan: { n: 'Cyan', p: 25 }, rainbow: { n: 'Rainbow', p: 60 }
    },
    pack: {
      animals: { n: 'Animals', p: 30, e: ['🦖', '🐳', '🦉', '🐧'] },
      sports: { n: 'Sports', p: 30, e: ['⚽', '🏀', '🎳', '🏆'] },
      cool: { n: 'Cool', p: 40, e: ['👑', '💎', '🚀', '👽'] },
      fantasy: { n: 'Fantasy', p: 55, e: ['🧙', '🐉', '🧚', '🦄'] },
      winter: { n: 'Winter', p: 55, e: ['🎅', '🦌', '⛄', '🎄'] },
      christmas: { n: 'Christmas Crew', p: 75, e: ['🧑‍🎄', '🧝', '🦌', '🎁'] }, festive: { n: 'Festive Friends', p: 85, e: ['🧸', '🍪', '🔔', '🛷'] }
    }
  };
  CAT.theme.galaxy = { n: 'Galaxy', p: 0, ex: true };
  CAT.frame.diamond = { n: 'Diamond', p: 0, ex: true };
  CAT.color.glitch = { n: 'Glitch', p: 0, ex: true };
  CAT.frame.frost = { n: 'Frostfire', p: 0, ex: true };
  CAT.frame.starlight = { n: 'Starlight', p: 85 };
  function fresh() {
    return {
      name: 'Player', avatar: '😎', games: {}, streak: 0, best: 0, coins: 0, earned: 0, snowflakes: 0, unlocked: { claw: false, snowball: false }, pity: 0, redeemedCodes: [], eventClaims: [], rewardReceipts: [],
      own: { theme: ['default'], frame: ['none'], color: ['default'], pack: [] },
      eq: { theme: 'default', frame: 'none', color: 'default' }
    };
  }
  function load() {
    try {
      var p = JSON.parse(localStorage.getItem(KEY));
      if (p && p.games) {
        var f = fresh(), k;
        for (k in f) if (p[k] === undefined) p[k] = f[k];
        for (k in f.own) if (!p.own[k]) p.own[k] = f.own[k];
        for (k in f.eq) if (!p.eq[k]) p.eq[k] = f.eq[k];
        for (k in f.unlocked) if (p.unlocked[k] === undefined) p.unlocked[k] = f.unlocked[k];
        if (typeof p.snowflakes !== 'number') p.snowflakes = 0;
        if (!Array.isArray(p.rewardReceipts)) p.rewardReceipts = [];
        return p;
      }
    } catch (e) {}
    return fresh();
  }
  function save(p) {
  try {
    p._chaosUpdatedAt = Date.now();
    localStorage.setItem(KEY, JSON.stringify(p));
    window.dispatchEvent(new CustomEvent('chaos-profile-saved', { detail: p }));
  } catch (e) {}
}
  function toast(msg) {
    try {
      var d = document.createElement('div');
      d.textContent = msg;
      d.style.cssText = 'position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:#1d1540;color:#fff;font:700 14px system-ui,sans-serif;padding:10px 16px;border-radius:999px;z-index:99;box-shadow:0 4px 16px rgba(0,0,0,.35);pointer-events:none;white-space:nowrap';
      document.body.appendChild(d);
      setTimeout(function () { d.remove(); }, 2800);
    } catch (e) {}
  }
  /* Results are saved from Blue's side (Player 1). result: 'win' | 'loss' | 'draw' */
  function record(game, result, vsCpu, resultId) {
    var p = load(), s = p.games[game] || (p.games[game] = { w: 0, l: 0, d: 0, cw: 0 }), c;
    p.rewardReceipts = p.rewardReceipts || [];
    var receipt = resultId ? String(resultId) : null;
    if (receipt && p.rewardReceipts.indexOf(receipt) >= 0) return false;
    if (result === 'win') {
      s.w++; p.snowflakes = (p.snowflakes || 0) + (game === 'snowball' ? 5 : 2); if (vsCpu) s.cw++;
      p.streak = (p.streak || 0) + 1;
      if (p.streak > (p.best || 0)) p.best = p.streak;
      c = 10 + (p.streak >= 3 ? 5 : 0);
    } else if (result === 'loss') { s.l++; p.streak = 0; c = 2; } else { s.d++; c = 3; }
    p.coins += c; p.earned += c;
    if (receipt) { p.rewardReceipts.push(receipt); if (p.rewardReceipts.length > 500) p.rewardReceipts = p.rewardReceipts.slice(-400); }
    save(p);
    toast((result === 'win' ? '🏆 Win saved · +' + (game === 'snowball' ? 5 : 2) + ' ❄️' : result === 'loss' ? 'Loss saved' : 'Draw saved') + ' · +' + c + ' 🪙');
    return true;
  }
  function buy(cat, id) {
    var p = load(), it = CAT[cat] && CAT[cat][id];
    if (!it) return { ok: false, msg: 'Item not found.' };
    if (p.own[cat].indexOf(id) >= 0) return { ok: false, msg: 'You already own that.' };
    if (it.ex) return { ok: false, msg: 'Only from the Prize Claw.' };
    if (p.coins < it.p) return { ok: false, msg: 'Need ' + (it.p - p.coins) + ' more 🪙' };
    p.coins -= it.p; p.own[cat].push(id);
    if (cat !== 'pack') p.eq[cat] = id;
    save(p);
    return { ok: true, msg: 'Bought ' + it.n + '!' + (cat !== 'pack' ? ' Equipped.' : ' New avatars unlocked.') };
  }
  function equip(cat, id) {
    var p = load();
    if (cat !== 'pack' && p.own[cat].indexOf(id) >= 0) { p.eq[cat] = id; save(p); return true; }
    return false;
  }
  function addCoins(n) { var p = load(); p.coins += n; p.earned += n; save(p); }
  function spend(n) { var p = load(); if (p.coins < n) return false; p.coins -= n; save(p); return true; }
  function isUnlocked(id) { return !!load().unlocked[id]; }
  function unlock(id) { var p = load(); p.unlocked[id] = true; save(p); }
  function pity(v) { var p = load(); if (v === undefined) return p.pity || 0; p.pity = v; save(p); return v; }
  function giveExclusive() {
    var p = load(), left = [], c, id;
    for (c in CAT) for (id in CAT[c]) if (CAT[c][id].ex && p.own[c].indexOf(id) < 0) left.push([c, id]);
    if (!left.length) return null;
    var e = left[Math.floor(Math.random() * left.length)];
    p.own[e[0]].push(e[1]); save(p);
    return { cat: e[0], id: e[1], name: CAT[e[0]][e[1]].n };
  }
  var REDEEM_CODES = {
    MERRYCHAOS: { coins: 125, message: 'Merry Chaos! +125 coins 🎄' },
    SNOWDAY: { coins: 75, message: 'Snow day bonus! +75 coins ❄️' },
    ARCADE2027: { coins: 100, message: 'Happy New Year! +100 coins 🎆' }
  };
  function redeemCode(raw) {
    var code = String(raw || '').trim().toUpperCase().replace(/\\s+/g, '');
    var reward = REDEEM_CODES[code], p = load();
    p.redeemedCodes = p.redeemedCodes || [];
    if (!code) return { ok: false, msg: 'Enter a code first.' };
    if (!reward) return { ok: false, msg: 'That code is not valid.' };
    if (p.redeemedCodes.indexOf(code) >= 0) return { ok: false, msg: 'You already redeemed that code.' };
    p.redeemedCodes.push(code); p.coins += reward.coins; p.earned += reward.coins;
    save(p); return { ok: true, msg: reward.message };
  }
  function claimEvent(id) {
    var p = load(); p.eventClaims = p.eventClaims || [];
    if (p.eventClaims.indexOf(id) >= 0) return { ok: false, msg: 'Reward already claimed!' };
    if (id === 'winterfest-2026') {
      p.eventClaims.push(id); p.coins += 100; p.earned += 100;
      if (p.own.theme.indexOf('winter') < 0) p.own.theme.push('winter');
      p.eq.theme = 'winter'; save(p);
      return { ok: true, msg: 'Winterfest claimed: Winterfest theme +100 coins! 🎄' };
    }
    return { ok: false, msg: 'Event reward unavailable.' };
  }
  // Winterfest dates were not present in the supplied project. Configure an ISO
  // timestamp in supabase-config.js; no expiration date is guessed here.
  function isWinterfestActive() {
    if (window.CHAOS_WINTERFEST_ACTIVE === true) return true;
    if (window.CHAOS_WINTERFEST_ACTIVE === false) return false;
    var end = window.CHAOS_WINTERFEST_END_AT;
    if (!end) return false;
    var t = Date.parse(end);
    return isFinite(t) && Date.now() < t;
  }
  function snowballAccess() {
    var p = load();
    return isWinterfestActive() || !!(p.unlocked && p.unlocked.snowball);
  }
  function unlockSnowball() {
    var p = load();
    if (p.unlocked && p.unlocked.snowball) return { ok: true, free: false, already: true };
    if ((p.snowflakes || 0) < 100) return { ok: false, msg: 'You need ' + (100 - (p.snowflakes || 0)) + ' more snowflakes.' };
    p.snowflakes -= 100;
    p.unlocked = p.unlocked || {}; p.unlocked.snowball = true;
    save(p);
    return { ok: true, free: false, already: false, msg: 'Snowball Showdown permanently unlocked!' };
  }
  function addSnowflakes(n) { var p = load(); p.snowflakes = Math.max(0, (p.snowflakes || 0) + Number(n || 0)); save(p); return p.snowflakes; }
  window.Arcade = {
    CAT: CAT, load: load, save: save, record: record, buy: buy, equip: equip, redeemCode: redeemCode, claimEvent: claimEvent,
    addCoins: addCoins, spend: spend, isUnlocked: isUnlocked, unlock: unlock, pity: pity, giveExclusive: giveExclusive,
    isWinterfestActive: isWinterfestActive, snowballAccess: snowballAccess, unlockSnowball: unlockSnowball, addSnowflakes: addSnowflakes,
    /* Resets wins/losses/streaks only. Coins, purchases, name and avatar are kept. */
    reset: function () { var p = load(); p.games = {}; p.streak = 0; p.best = 0; save(p); }
  };
  function mountSnowflakeChip() {
    if (document.getElementById('snowflakes') || document.querySelector('.chaos-snowflake-chip')) return;
    var chip = document.createElement('div'); chip.className = 'chaos-snowflake-chip';
    chip.textContent = '❄️ ' + (load().snowflakes || 0);
    chip.style.cssText = 'position:fixed;z-index:80;top:calc(10px + env(safe-area-inset-top,0px));right:10px;padding:7px 12px;border-radius:999px;background:linear-gradient(120deg,#e5faff,#a9e7fa);color:#123d55;border:1px solid #83d8ee;box-shadow:0 5px 18px rgba(0,0,0,.16);font:800 13px system-ui;pointer-events:none';
    document.body.appendChild(chip);
    function update(){ chip.textContent = '❄️ ' + (load().snowflakes || 0); }
    window.addEventListener('chaos-profile-saved', update);
    window.addEventListener('pageshow', update);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountSnowflakeChip, { once: true }); else mountSnowflakeChip();
})();
