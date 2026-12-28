// 모든 학습 파일을 검사하고 data/index.json 을 다시 만듭니다: node tools/check.mjs
import fs from 'node:fs';
const dir = new URL('../data/lessons/', import.meta.url), errs = [], seen = {}, out = [];
const str = v => typeof v === 'string' && v.trim().length > 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
  let l; const bad = m => errs.push(`${f}: ${m}`);
  try { l = JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')); } catch (e) { bad('JSON 오류 ' + e.message); continue; }
  if (!/^\d{4}-\d\d-\d\d$/.test(l.id) || f !== l.id + '.json') bad('id가 파일 이름(날짜)과 달라요');
  const v = l.video || {};
  if (!/^[\w-]{11}$/.test(v.youtubeId || '')) bad('youtubeId 오류');
  if (seen[v.youtubeId]) bad(`이미 쓴 영상 (${seen[v.youtubeId]})`); seen[v.youtubeId] = l.id;
  if (!(v.seconds >= 420 && v.seconds <= 840)) bad('영상 길이는 7~14분');
  for (const k of ['title', 'speaker', 'channel']) if (!str(v[k])) bad('video.' + k);
  if (!/^https:\/\//.test(v.transcriptUrl || '')) bad('transcriptUrl');
  for (const k of ['topic', 'level', 'why', 'finalTask']) if (!str(l[k])) bad(k);
  if (l.questions?.length !== 3) bad('질문 3개 필요');
  if (l.vocab?.length !== 5) bad('어휘 5개 필요');
  for (const w of l.vocab || []) {
    for (const k of ['word', 'ipa', 'pos', 'ko', 'note', 'example', 'exampleKo', 'homework']) if (!str(w[k])) bad(`${w.word}: ${k}`);
    if (!['C1', 'C2'].includes(w.level)) bad(`${w.word}: level`);
    if (!w.forms?.length || !w.colloc?.length) bad(`${w.word}: forms/colloc`);
    else if (!w.forms.some(x => w.example.toLowerCase().includes(x.toLowerCase()))) bad(`${w.word}: 예문에 단어가 없어요`);
    if (!(w.start >= 0 && w.end - w.start >= 4 && w.end - w.start <= 25 && w.end <= v.seconds)) bad(`${w.word}: 구간 오류`);
  }
  out.push({ id: l.id, title: v.title, speaker: v.speaker, youtubeId: v.youtubeId, topic: l.topic, words: (l.vocab || []).map(w => w.word) });
}
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
fs.writeFileSync(new URL('../data/index.json', import.meta.url), JSON.stringify(out.reverse(), null, 1) + '\n');
console.log(`OK ${out.length}개 학습`);
