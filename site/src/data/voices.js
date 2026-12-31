
export const LINES = {"spot":["在那裡！","發現目標！","有人！","找到你了！"],"hear":["嗯？","什麼聲音？","誰在那裡？","有動靜…"],"lost":["躲哪去了？","別跑！","追！"],"search":["人呢？","出來啊！","我知道你在附近…"],"calm":["大概是聽錯了。","算了，回去守著。","沒事了。"],"flank":["我繞過去！","包抄他！"],"reload":["換彈！","掩護我，換彈！","彈匣空了！"],"frag":["手榴彈！","吃這個！"],"flash":["閃光彈！"],"molotov":["燒死你！","汽油彈！"],"smoke":["煙霧彈！","換位置！"],"nade":["手榴彈！快閃！","快跑！"],"hurt":["啊！","可惡！","我中彈了！","呃！"],"die":["呃啊…","不…","啊——"],"blind":["我看不到了！","眼睛…！"],"burn":["好燙！","著火了！"],"kill":["解決了。","倒了！","搞定。"],"taunt":["出來！你們被包圍了！","放下武器！","投降吧，跑不掉的！","我們有的是時間！","把手舉起來，慢慢走出來！","你們已經沒有退路了！"],"push":["上！衝進去！","破門！","全部上！","進攻！進攻！"],"escort":["先生，等一下！","喂，那邊不能進去！","這位客人，請等一下。"],"getout":["這裡是員工區，請你出去。","客人不能進來，請出去。","出去，下次我就叫警察了。"],"okay":["好，別再進來了。","下次別亂跑。","外面請。"],"radio":["收到，我過去看看。","收到，過去看一下。"]};
export const LINE_KEYS = Object.keys(LINES);
export const BY_TYPE = {"merc":{"spot":["接敵！","發現目標！","在那裡！"],"hurt":["被打中了！","可惡！"]},"boss":{"spot":["擅闖霧神祠者，死！","護衛，殺了他！"],"hurt":["放肆！"],"die":["霧神…救我…"],"kill":["獻給霧神。"]},"sniper":{"spot":["目標鎖定。","別動…","看到你了。"],"lost":["躲起來了…","我等你出來。"],"calm":["回去盯著。"],"reload":["上膛。"],"kill":["命中。","一槍。"],"hurt":["嘖！","被發現了！"]},"dog":{"spot":["汪！汪汪！","嗚——汪！"],"hurt":["嗷！"],"die":["嗚…"]},"zombie":{"spot":["呃啊——"],"hurt":["呃！"],"die":["呃…"]},"mistman":{"spot":["嘶——！"],"hurt":["嘶！"],"die":["……"]},"foreman":{"spot":["誰准你進來的！","給我轟出去！"],"hurt":["你找死！"],"die":["我的…礦…"]},"bear":{"spot":["吼——！"],"hurt":["吼！"],"die":["嗚喔…"]},"elite":{"spot":["接敵！","目標確認！"],"reload":["換彈，掩護！"],"kill":["目標清除。"]},"commander":{"spot":["全員開火！","目標出現，消滅他！"],"hurt":["我中彈了，掩護！"],"die":["撤…撤退…"]},"sniperboss":{"spot":["我看到你了。","你逃不掉的。"],"lost":["我會等你出來。"],"hurt":["有意思。"],"kill":["又一個。","一發就夠了。"],"die":["好…槍法…"]},"director":{"spot":["又一個病人…","手術時間到了。"],"hurt":["不准亂動！"],"die":["我的…病人們…"]},"patient":{"spot":["嘻嘻嘻…","啊啊啊！"],"hurt":["好痛！"],"die":["醫生…"]},"mutant":{"spot":["吼喔——！"],"hurt":["嘎！"],"die":["……"]},"sewerhunter":{"spot":["嘶啊——！","咯咯咯…"],"hurt":["嘶！"],"die":["咯…"]},"sewerpouncer":{"spot":["咯——！"],"hurt":["嘎！"],"die":["……"]},"sewerlurker":{"spot":["呼嚕嚕…"],"hurt":["嘶——！"],"die":["呃…"]},"sewerboss":{"spot":["吼嗚嗚——！"],"hurt":["吼！"],"die":["嗚喔喔…"]}};
export function linesOf(type, key, beast) {
  const own = Object.hasOwn(BY_TYPE, type) ? BY_TYPE[type] : null;
  if (own && Object.hasOwn(own, key)) return own[key];
  if (beast) return null;
  return Object.hasOwn(LINES, key) ? LINES[key] : null;
}
export function lineText(type, key, v, beast) {
  const list = linesOf(type, key, beast);
  if (!list || !list.length) return '';
  return list[((v % list.length) + list.length) % list.length];
}
