const assert = require('node:assert/strict'),
  { crc32 } = require('node:zlib');
module.exports = async (page, expected) => {
  const zip = Buffer.from(
    await page.evaluate(async () =>
      Array.from(
        new Uint8Array(await (await fetch(document.querySelector('#download').href)).arrayBuffer()),
      ),
    ),
  );
  const files = new Map();
  let i = 0;
  while (zip.readUInt32LE(i) === 0x04034b50) {
    const n = zip.readUInt16LE(i + 26),
      start = i + 30 + n,
      end = start + zip.readUInt32LE(i + 18);
    const name = zip.toString('utf8', i + 30, start),
      data = zip.subarray(start, end);
    assert.equal(crc32(data), zip.readUInt32LE(i + 14));
    assert(!files.has(name));
    files.set(name, data);
    i = end;
  }
  assert.equal(zip.readUInt32LE(i), 0x02014b50);
  assert.equal(zip.readUInt16LE(zip.length - 12), files.size);
  const meta = JSON.parse(files.get('attempt.json'));
  assert.equal(meta.student_identifier, meta.student_name);
  assert.equal(meta.student_name, await page.inputValue('#student-id'));
  assert.equal(meta.whatsapp_number, '+96891234567');
  const rows = meta.responses || meta.questions?.filter((q) => q.audio_file) || [meta];
  assert.deepEqual(
    rows.map((q) => q.conversion_status),
    expected,
  );
  for (const q of rows) {
    const ref = q.recording_reference || q.audio_file,
      original = q.original_audio_file;
    assert.equal(files.get(ref).length, q.audio_bytes);
    assert.equal(files.get(original).length, q.original_audio_bytes);
    assert(
      original.endsWith(
        q.original_audio_mime.includes('mp4')
          ? '.m4a'
          : q.original_audio_mime.includes('ogg')
            ? '.ogg'
            : '.webm',
      ),
    );
    assert((q.duration_seconds || q.speaking_duration_seconds) > 0);
    if (q.conversion_status === 'mp3') {
      assert(ref.endsWith('.mp3'));
      assert(original.startsWith('originals/'));
    } else assert.equal(ref, original);
  }
  await page.evaluate(async (m) => {
    const { sets, cards, content } = await import('./content.js');
    if (sets)
      for (const r of m.responses) {
        if (
          r.exact_question_text_snapshot !==
          sets.find((s) => s.title === m.set_title).questions[r.question_number - 1]
        )
          throw Error('Question mismatch');
      }
    if (cards && cards.find((c) => c.id === m.card_id).text !== m.exact_card_text_snapshot)
      throw Error('Card mismatch');
    if (content)
      for (const q of m.questions) {
        if (q.text !== content.questions[q.id.slice(-3)]) throw Error('Question mismatch');
      }
  }, meta);
  console.log([...files.keys()]);
};
