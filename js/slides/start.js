/* Slideshows for Start here: counting, more or less, making 10. */
'use strict';
const some = () => T(THING_NAMES[thing][1]);

/* two towers side by side: the lines along the top and bottom make the sign */
function towerSign(a, b) {
  const u = Math.min(26, 176 / Math.max(a, b)), base = 208, w = Math.min(60, u * 1.6), [x1, x2] = [SW() / 2 - 105, SW() / 2 + 105], y = v => base - v * u;
  return [
    range(a).map(i => tok('a' + i, [x1, y(i + 0.5)], asTile('a', w, u))), range(b).map(i => tok('b' + i, [x2, y(i + 0.5)], asTile('b', w, u))),
    `<g ${an(1)}><path d="M${r6(x1 + w / 2 + 10)} ${r6(y(a))}L${r6(x2 - w / 2 - 10)} ${r6(y(b))}M${r6(x1 + w / 2 + 10)} ${base}H${r6(x2 - w / 2 - 10)}" stroke="${HEX.ink}" stroke-width="7" stroke-linecap="round"/></g>`,
    label(x1, base + 24, a, { fill: HEX.a, size: 20 }), label(x2, base + 24, b, { fill: HEX.b, size: 20 })];
}

Object.assign(SLIDES, {
  'count/count': {
    key: T('The last number you say is how many there are.'),
    show: ({ n }) => {
      const tens = Math.floor(n / 10), left = n % 10, big = n > 20, look = big ? asDot : asThing, loose = scattered(n, TALL), room = tenRoom(Math.ceil(n / 10)), framed = [room.box, group('c', range(n).map(room.at), look('c', room.s))];
      const pile = scene(TALL, group('c', loose, look('c', loose.gap)));
      if (big) {
        const fives = f => { const [x, y] = room.at(f * 10 + 7); return [x, y - room.s / 2]; };
        return [
          [T('Here are a lot of dots. Counting them one by one is slow.'), pile, qm],
          [T('Put them in groups of 10.'), scene(TALL, framed), qm],
          [T`Count the full tens: ${inSteps(10, tens)}.`, scene(TALL, framed, range(tens).map(f => badge(...fives(f), (f + 1) * 10, f * 4))), C(tens * 10)],
          ...(left ? [[T`Now count on the ones that are left: ${countTo(tens * 10, left)}.`, scene(TALL, framed, range(left).map(i => { const [x, y] = room.at(tens * 10 + i); return tag(x, y + 4, tens * 10 + i + 1, i * 3, { size: r6(room.s * 0.4), fill: '#fff' }); })), C(n)]] : []),
          [T`${plural(tens, 'ten')} and ${plural(left, 'one')} make ${C(n)}.`, `<div class="center">${blocks(hto(n), 'c', { u: 11 })}</div>`, `${tens * 10} + ${left} = ${C(n)}`]];
      }
      const line = spots(n, [0, 0, SW(), TALL - 14], { across: 5, most: n > 10 ? 58 : 84, tall: 1.38 }), s = line.gap * 0.72, row = group('c', line, look('c', s)), said = line.map(([x, y], i) => tag(x, y + s * 0.5 + 13, i + 1, i * 4, { size: 17 })), [ex, ey] = line[n - 1];
      return [
        [T`Here are some ${some()}. How many are there?`, pile, qm],
        [T('Put them in rows, so you do not miss any.'), scene(TALL, row), qm],
        [T('Touch each one once. Say one number each time.'), scene(TALL, row, said), countTo(0, n)],
        [T`The last number you said is ${C(n)}. So there {1:is|are} ${C(n)}.`, scene(TALL, row, line.map(([x, y], i) => label(x, y + s * 0.5 + 13, i + 1, { size: 17 })), ring(ex, ey + 8, s * 1.35, s + 27)), `${C(n)} <span class="word">${words(n)}</span>`],
        n > 10 ? [T`${plural(tens, 'full ten')} and ${left} more make ${C(n)}.`, scene(TALL, framed), `${tens * 10} + ${left} = ${C(n)}`]
          : [T`Move them about. There are still ${C(n)}.`, scene(TALL, framed), C(n)]];
    }
  },

  'more-less/compare': {
    key: T('Match them one to one. The group with some left over has more.'),
    ok: s => s.a > 0 && s.b > 0 && s.a !== s.b,
    show: ({ a, b }) => {
      const k = compare(a, b), d = Math.abs(a - b), big = Math.max(a, b), [hi, lo] = a > b ? [A(a), B(b)] : [B(b), A(a)], ask = `${A(a)} ${qm} ${B(b)}`, done = `${A(a)} ${k.sign} ${B(b)}`;
      if (big > 20) {
        const [x, y] = [hto(a), hto(b)], pic = row(A(a), blocks(x, 'a', { u: 11 })) + row(B(b), blocks(y, 'b', { u: 11 }));
        return [
          [T`Which is more, ${A(a)} or ${B(b)}?`, pic, ask],
          [T`Look at the tens first: ${A(plural(x[1], 'ten'))} and ${B(plural(y[1], 'ten'))}.`, row(A(x[1] * 10), blocks([0, x[1], 0], 'a', { u: 11 })) + row(B(y[1] * 10), blocks([0, y[1], 0], 'b', { u: 11 })), ask],
          [x[1] === y[1] ? T`The tens match, so look at the ones: ${A(x[2])} and ${B(y[2])}.` : T`${hi} has more tens, so it is bigger. The ones do not matter.`, pic, ask],
          [T('The wide side of the sign faces the bigger number.'), pic, done]];
      }
      const look = cubesOr(a + b), W = SW(), g = Math.min(66, (W - 24) / big), [y1, y2] = [TALL / 2 - Math.max(34, g * 0.8), TALL / 2 + Math.max(34, g * 0.8)], x = i => W / 2 + (i - (big - 1) / 2) * g;
      const [pa, pb] = sides(a, b), rows = [range(Math.min(a, b)).map(i => `<path d="M${r6(x(i))} ${r6(y1)}V${r6(y2)}" stroke="${HEX.line}" stroke-width="4"/>`), group('a', range(a).map(i => [x(i), y1]), look('a', g * 0.9)), group('b', range(b).map(i => [x(i), y2]), look('b', g * 0.9))];
      const from = Math.min(a, b);
      return [
        [T`${A(a)} blue and ${B(b)} orange. Which is more?`, scene(TALL, group('a', pa, look('a', pa.gap)), group('b', pb, look('b', pb.gap))), ask],
        [T('Line them up. Give each one a partner.'), scene(TALL, rows), ask],
        [T`${C(d)} with no partner. So ${hi} is ${C(d)} more than ${lo}.`, scene(TALL, rows, ring((x(from) + x(big - 1)) / 2, a > b ? y1 : y2, d * g + 4, g + 8)), ask],
        [T('Stack them up. The sign is wide beside the bigger number.'), scene(TALL, towerSign(a, b)), done]];
    }
  },

  'make-ten/make': {
    key: T('Every number up to 10 has a partner that makes 10.'),
    show: ({ w, a }) => {
      const b = w - a, ask = `${A(a)} + ${qm} = ${C(w)}`, done = eq(a, '+', b, w);
      if (w > 20) {
        const one = (10 - a % 10) % 10, rest = b - one, stop = a + one, line = (hops, at) => numberLine(0, 100, hops, at, { unit: narrow ? 10 : 5, lanes: 1, points: [{ v: a, cls: 'a', below: true }] }), h1 = { from: a, to: stop, cls: 'b', label: '+' + one }, h2 = { from: stop, to: w, cls: 'b', label: '+' + rest };
        return [
          [T`Start at ${A(a)}. We want to get to ${C(w)}.`, line([], a), ask],
          ...(one ? [[T`Hop to the next ten. That is ${B(one)}.`, line([h1], stop), ask]] : []),
          ...(rest ? [[T`Hop in tens to ${C(w)}. That is ${B(rest)}.`, line(one ? [h1, h2] : [h2], w), one ? ask : done]] : []),
          [one && rest ? T`${one} and ${rest} make ${B(b)}.` : T`So the partner of ${A(a)} is ${B(b)}.`, line([one && h1, rest && h2].filter(Boolean), w), done]];
      }
      const room = tenRoom(Math.ceil(w / 10), TALL, w), look = c => asDot(c, room.s), blue = from => group('a', range(a).map(i => room.at(from + i)), look('a')), orange = from => group('b', range(b).map(i => room.at(from + i)), look('b'), i => ({ i: i * 2 }));
      const away = spots(a, narrow ? [0, TALL - 44, SW(), 44] : [SW() - 110, 0, 110, TALL], { across: narrow ? 10 : 2, most: 30 });
      return [
        [T`This tray has ${C(w)} places. ${A(a)} {1:is|are} full.`, scene(TALL, room.box, blue(0)), ask],
        [T`Count the empty places: ${countTo(0, b)}.`, scene(TALL, room.box, blue(0), range(b).map(i => { const [x, y] = room.at(a + i); return tag(x, y + 6, i + 1, i * 4, { size: 18, fill: HEX.b }); })), ask],
        [T`Fill them up. ${A(a)} and ${B(b)} make ${C(w)}.`, scene(TALL, room.box, blue(0), orange(a)), done],
        [T`Swap them round. ${B(b)} and ${A(a)} make ${C(w)} too.`, scene(TALL, room.box, orange(0), blue(b)), `${B(b)} + ${A(a)} = ${C(w)}`],
        [T`Take the ${A(a)} away and ${B(b)} {1:is|are} left.`, scene(TALL, room.box, orange(0), group('a', away, asDot('a', away.gap), () => ({ gone: true }))), `${C(w)} − ${A(a)} = ${B(b)}`]];
    }
  }
});
