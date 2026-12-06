// Story data and the generator. No network: every story is built from these templates.
// Tokens in {braces} are filled in by fill(). Pronoun tokens: {they} {them} {their} {They} {Their},
// and the friend's: {fthey} {fthem} {ftheir} {Fthey}.

export const ANIMALS = [
  { id: "bunny", kind: "bunny", name: "Pip", emoji: "🐰", pron: "she", moves: "hopped", feature: "soft, floppy ears", play: "hop through the clover" },
  { id: "owl", kind: "owl", name: "Ollie", emoji: "🦉", pron: "he", moves: "fluttered", feature: "big, round eyes", play: "glide from branch to branch" },
  { id: "bear", kind: "bear", name: "Bo", emoji: "🐻", pron: "he", moves: "padded", feature: "warm, fuzzy paws", play: "hunt for honey" },
  { id: "fox", kind: "fox", name: "Luna", emoji: "🦊", pron: "she", moves: "trotted", feature: "bushy orange tail", play: "chase falling leaves" },
  { id: "elephant", kind: "elephant", name: "Ellie", emoji: "🐘", pron: "she", moves: "plodded", feature: "long, gentle trunk", play: "splash in puddles" },
  { id: "turtle", kind: "turtle", name: "Tito", emoji: "🐢", pron: "he", moves: "crept", feature: "smooth green shell", play: "explore, one slow step at a time" },
  { id: "penguin", kind: "penguin", name: "Pia", emoji: "🐧", pron: "she", moves: "waddled", feature: "shiny black flippers", play: "slide on her tummy" },
  { id: "dragon", kind: "dragon", name: "Ember", emoji: "🐉", pron: "he", moves: "flapped", feature: "tiny golden wings", play: "blow little smoke rings" },
];

export const PLACES = [
  { id: "forest", name: "the Whispering Forest", short: "Whispering Forest", emoji: "🌲",
    intro: "where tall pine trees swayed and the moss was as soft as a pillow",
    night: "The fireflies blinked on, one by one, like tiny lanterns.",
    sound: "the leaves rustled, hush, hush", path: "past the tall, quiet pines",
    count: "firefly", counts: "fireflies", bed: "a nest of moss under the old oak tree" },
  { id: "beach", name: "Seashell Bay", short: "Seashell Bay", emoji: "🏖️",
    intro: "where the sand was warm and the waves went shhh, shhh",
    night: "The moon made a long silver path across the water.",
    sound: "the waves whispered, shhh, shhh", path: "along the edge of the sleepy sea",
    count: "wave", counts: "waves", bed: "a hollow in the dunes, lined with soft sea grass" },
  { id: "snow", name: "Snowy Mountain", short: "Snowy Mountain", emoji: "🏔️",
    intro: "where the snow sparkled like sugar and the air smelled of pine",
    night: "Stars popped out, one by one, over the white peaks.",
    sound: "the wind hummed a quiet song", path: "past the snowy rocks and frosty trees",
    count: "snowflake", counts: "snowflakes", bed: "a snug little cave with a blanket of moss" },
  { id: "garden", name: "the Sunflower Garden", short: "Sunflower Garden", emoji: "🌻",
    intro: "where the flowers nodded their big yellow heads",
    night: "The flowers folded up their petals, ready for the night.",
    sound: "the crickets sang their sleepy song", path: "past the nodding flowers and the old stone wall",
    count: "star", counts: "stars", bed: "a basket of rose petals by the garden gate" },
  { id: "moon", name: "the Moon", on: "on", short: "Moon", emoji: "🌙",
    intro: "where the ground was silvery and every step went boing",
    night: "Earth glowed blue and green in the sky, like a big night-light.",
    sound: "the stars twinkled without making a sound", path: "past the silver hills and the quiet craters",
    count: "star", counts: "stars", bed: "a soft crater full of warm moon dust" },
  { id: "clouds", name: "Cloud Castle", short: "Cloud Castle", emoji: "☁️",
    intro: "high above the world, where the floors were made of soft white clouds",
    night: "The sky turned purple, then deep, deep blue.",
    sound: "the breeze whistled softly through the towers", path: "along the fluffy cloud bridges",
    count: "star", counts: "stars", bed: "a cloud bed as fluffy as cotton" },
];

export const FEELINGS = [
  { id: "scared", label: "Scared", emoji: "😨",
    start: "felt a little scared. The night seemed very big and very dark",
    body: "Every shadow looked like something that might jump out and say boo.",
    resolve: "Now the dark did not seem scary at all. It felt soft and quiet, like a big blanket tucking in the whole world." },
  { id: "lonely", label: "Lonely", emoji: "🥺",
    start: "felt a little lonely",
    body: "Everyone else seemed to be tucked in somewhere far away, and the night felt very wide.",
    resolve: "{N} did not feel lonely anymore. Friends, {they} knew now, are never as far away as they seem." },
  { id: "worried", label: "Worried", emoji: "😟",
    start: "felt worried",
    body: "Thoughts about tomorrow kept spinning round and round, like leaves in the wind.",
    resolve: "The spinning thoughts slowed down and settled, like leaves landing softly on the ground. Tomorrow could wait until tomorrow." },
  { id: "grumpy", label: "Grumpy", emoji: "😠",
    start: "felt grumpy",
    body: "Nothing had gone right today, and {their} face was scrunched up in a great big frown.",
    resolve: "The frown melted away. The grumpy feeling had floated off like a little grey cloud, and {N} felt calm." },
  { id: "excited", label: "Too excited", emoji: "🤩",
    start: "felt much too excited to sleep",
    body: "{Their} feet wiggled, {their} nose twitched, and {their} eyes would not stay closed.",
    resolve: "All that wiggly, jiggly feeling began to settle, slow and soft, like snow falling." },
  { id: "sad", label: "Sad", emoji: "😢",
    start: "felt a little sad",
    body: "It had been a long day, and something small had gone wrong, and that small thing felt big tonight.",
    resolve: "The sad feeling was smaller now, small enough to fit in a pocket, and the cozy feeling was much bigger." },
  { id: "happy", label: "Happy", emoji: "😊",
    start: "felt happy and cozy",
    body: "It had been a wonderful day, and {they} wanted to remember every bit of it.",
    resolve: "{N} felt even happier now, warm all the way down to {their} toes." },
];

export const LESSONS = [
  { id: "sharing", label: "Sharing", emoji: "🤝", title: "and the Glowing Pebble", text: [
    "Just then, something twinkled in the grass. {N} {moves} over and found a smooth, round pebble that glowed softly, like a tiny fallen star.",
    "“It's mine,” {N} whispered, holding it close. “All mine.” Soon there was a rustle nearby, and out came {F} the {FK}, looking a little cold and a little sad. “Oh,” said {F}. “What a beautiful light. I wish I had something to hold tonight.”",
    "{N} looked at the glowing pebble. {They} wanted to keep it. But {they} looked at {F}'s sad face, too. {N} took a slow breath. “We can share it,” {they} said. “You hold it first, and then it's my turn.”",
    "{F}'s face lit up brighter than the pebble. They passed it back and forth, and something funny happened. Every time they shared it, the little light seemed to glow a bit warmer. “Sharing makes good things grow bigger,” said {F}. And {N} knew it was true.",
  ] },
  { id: "brave", label: "Being brave", emoji: "🦁", title: "and the Noise in the Night", text: [
    "Then, from the shadows, came a sound. Crick... crack... crick. {N} held very still. “What was that?” {they} whispered. {Their} heart went thump, thump, thump.",
    "{N} wanted to hide. But the sound came again, and this time there was a tiny voice, too. “Hello? Is anyone there?” {N} took one small, careful step. Then another. “I can be brave,” {they} said softly, “even if I'm a little scared.”",
    "Behind a bush, {they} found {F} the {FK}, tangled up in some long, twisty vines. “I got lost in the dark,” said {F}, “and now I'm stuck.” {N} gently pulled the vines away, one at a time, until {F} was free.",
    "“Thank you,” said {F}. “You were so brave.” {N} smiled. “I was scared,” {they} said. “But I came anyway.” And that is what being brave really means. Not that you are never scared, but that you try, even when you are.",
  ] },
  { id: "kind", label: "Being kind", emoji: "💛", title: "and the Lost Friend", text: [
    "Just then, {N} heard a small sniffle. There, all alone, sat {F} the {FK}, with big tears rolling down {ftheir} cheeks. “What's wrong?” asked {N}. “I wandered too far,” said {F}, “and now I can't find my way home. And it's getting so dark.”",
    "{N} could have said goodnight and gone to bed. But {they} didn't. {N} sat down right next to {F}. “Don't worry,” {they} said. “I'll help you.”",
    "Together they walked, side by side, {path}. {N} told silly jokes along the way, and soon {F} was giggling instead of crying. At last they saw {F}'s home, with a warm light in the window. “Thank you,” said {F}, giving {N} a big hug. “You're a true friend.”",
    "As {N} went back, {they} felt a warm glow inside, as if {they} had swallowed a little bit of sunshine. A little kindness, {N} thought, can light up the whole night.",
  ] },
  { id: "tryagain", label: "Trying again", emoji: "🧱", title: "and the Wobbly Tower", text: [
    "Before bed, {N} wanted to do one last thing: build a tower of smooth stones, as tall as {they} could make it. {N} stacked one stone, then two, then three... and crash! The tower tumbled down. {They} tried again. One, two, three, four... crash!",
    "“I can't do it!” {N} cried. Just then, {F} the {FK} {fmoves} over. “Can I tell you a secret?” said {F}. “When something is hard, take a big breath, go slowly, and try again. And big, flat stones go at the bottom.”",
    "{N} took a big breath. {They} picked the biggest, flattest stone and set it down gently. Then a smaller one. Then a smaller one, slow and careful. Five... six... seven! The tower stood tall and still.",
    "“I did it!” said {N}. “You did,” said {F}. “Because you didn't give up.” {N} looked at the tower, and then up at the sky. When something is hard, {they} thought, I can take a breath and try again.",
  ] },
  { id: "truth", label: "Telling the truth", emoji: "🌟", title: "and the Little Boat", text: [
    "Earlier that day, {N} had been playing near {F} the {FK}'s favorite thing: a little boat made of bark, with a leaf for a sail. {N} had bumped it by accident, and the leaf sail had torn. Nobody had seen.",
    "Now, as the night grew quiet, the secret felt heavy, like a stone in {their} pocket. “Maybe nobody will ever know,” {N} thought. But the heavy feeling would not go away. So {N} {moves} over to {F}. “I have something to tell you,” {they} said in a small voice. “I bumped your boat, and the sail tore. I'm sorry.”",
    "{F} was quiet for a moment. Then {fthey} smiled. “Thank you for telling me the truth,” said {F}. “That was brave. Let's fix it together.” So they found a new leaf, the biggest and greenest one, and tied it on with a blade of grass. The boat looked even better than before.",
    "And the heavy feeling? It was gone. {N}'s heart felt as light as a feather. Telling the truth can be hard, {N} thought, but it makes your heart feel light.",
  ] },
  { id: "askhelp", label: "Asking for help", emoji: "🙋", title: "and the Highest Berry", text: [
    "Before bed, {N} wanted one last treat: the sweetest, juiciest berry, high up on a branch. {N} stretched. {They} jumped. {They} stood on tiptoe and reached as far as {they} could. But the berry was too high. “I should be able to do this all by myself,” {N} grumbled.",
    "Just then, {F} the {FK} came by. {N} almost said nothing. Asking for help felt a little hard. But {they} took a breath and said, “{F}, could you help me, please?” “Of course!” said {F}. “Let's do it together.”",
    "{F} held steady while {N} climbed up on {ftheir} back. Up, up, up {N} reached, and pop! Down came the berry, and a second one, too. They sat together and ate them slowly, one small bite at a time. They were the best berries {N} had ever tasted.",
    "“Thank you,” said {N}. “Asking for help was a good idea.” “Asking for help is a strong thing to do,” said {F}. “That's what friends are for.”",
  ] },
  { id: "thankful", label: "Being thankful", emoji: "🙏", title: "and the Three Good Things", text: [
    "Just then, {F} the {FK} {fmoves} by and sat down next to {N}. “Do you want to play a bedtime game?” asked {F}. “It's called Three Good Things. You think of three good things that happened today.”",
    "{N} wasn't sure. But {they} closed {their} eyes and thought hard. “One,” said {N}, “I had a yummy breakfast.” “That's a good one,” said {F}. “Two,” said {N}, a little louder, “I saw a rainbow after the rain.” {F} nodded. “And three,” said {N}, smiling now, “I got to sit here with you.”",
    "{F} smiled back. “My three good things,” said {F}, “are a warm bath, a funny joke, and you.” They sat together quietly, watching the sky.",
    "{N} noticed that {their} heart felt full and warm, like a cup of warm milk. When we remember the good things, {they} thought, there is always something to be thankful for.",
  ] },
];

const OPENINGS = [
  "Once upon a time, {inP}, {intro}, there lived a little {K} named {N}. {N} had {feature}, and {they} loved to {play}. {night}",
  "Far away, {inP}, {intro}, the sun was sinking low and orange. A little {K} named {N} {moves} slowly toward bed. {N} had {feature}, and {they} had spent all day trying to {play}. {night}",
  "{InP}, {intro}, the day was nearly over. A little {K} named {N} yawned a great big yawn. All day long, {N} had loved to {play}, and now {their} {feature} felt tired. {night}",
];

const BREATHS = [
  "{N} took a big, slow breath in... and let it out, as soft as a whisper. In... and out. In... and out. Far away, {sound}.",
  "{They} breathed in slowly, like smelling a flower... and breathed out slowly, like blowing out a candle. In... and out. All around, {sound}.",
];

const PRON = {
  she: { they: "she", them: "her", their: "her" },
  he: { they: "he", them: "him", their: "his" },
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// mulberry32: small seeded PRNG so a story number always gives the same story.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
export const byId = (arr, id) => arr.find((x) => x.id === id) || arr[0];

export function makeStory({ animal, place, feeling, lesson, seed, child }) {
  const A = byId(ANIMALS, animal), P = byId(PLACES, place), F = byId(FEELINGS, feeling), L = byId(LESSONS, lesson);
  const r = rng(seed);
  const friend = pick(r, ANIMALS.filter((x) => x.id !== A.id));
  const p = PRON[A.pron], fp = PRON[friend.pron];
  const tok = {
    N: A.name, K: A.kind, moves: A.moves, feature: A.feature, play: A.play,
    they: p.they, them: p.them, their: p.their, They: cap(p.they), Their: cap(p.their),
    F: friend.name, FK: friend.kind, fmoves: friend.moves,
    fthey: fp.they, fthem: fp.them, ftheir: fp.their, Fthey: cap(fp.they),
    P: P.name, inP: `${P.on || "in"} ${P.name}`, InP: cap(`${P.on || "in"} ${P.name}`), intro: P.intro, night: P.night, sound: P.sound, path: P.path, bed: P.bed,
  };
  const fill = (s) => s.replace(/\{(\w+)\}/g, (m, k) => (k in tok ? tok[k] : m));

  const n = 3 + Math.floor(r() * 3); // count to 3, 4 or 5
  const words = ["One", "two", "three", "four", "five"];
  const counting = `{N} began to count the ${P.counts}. ` +
    words.slice(0, n).map((w, i) => `${w} ${i === 0 ? P.count : P.counts}...`).join(" ");
  const goodnight = child
    ? `Goodnight, {N}. Goodnight, ${P.short}. And goodnight to you, ${child}. Sweet dreams.`
    : `Goodnight, {N}. Goodnight, ${P.short}. And goodnight to you, too. Sweet dreams.`;

  const paragraphs = [
    pick(r, OPENINGS),
    `But tonight, {N} ${F.start}. ${F.body}`,
    ...L.text,
    F.resolve,
    `Then {N} ${A.moves} back to ${P.bed}, and snuggled in. ` + pick(r, BREATHS),
    counting + " {Their} {feature} felt heavy and warm. {Their} eyes grew sleepy, and slowly, slowly, they closed.",
    goodnight,
  ].map(fill);

  const title = `${A.name} the ${cap(A.kind)} ${L.title}`;
  const wordCount = paragraphs.join(" ").split(/\s+/).length;
  return { title, paragraphs, wordCount, friend, A, P, F, L };
}

// Split a paragraph into sentences for read-aloud and highlighting. Keeps a closing quote with its sentence.
export function sentences(paragraph) {
  return paragraph.split(/(?<=[.!?…]”?)\s+(?=[“A-Z])/).filter(Boolean);
}
