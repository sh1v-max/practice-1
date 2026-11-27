// =====================================================================
// ARRAY TRANSFORM METHODS — in depth
// forEach · map · filter · reduce · reduceRight · flatMap
// Run: node 02-array-transform.js
// =====================================================================
//
// All six are "higher-order functions": they take YOUR function (a callback)
// and call it once per element. None of them change the original array.
//
// Callback signature (all except reduce):  (element, index, array) => ...
// reduce's callback:                       (accumulator, element, index, array) => ...
//
// Quick pick:
//   want to DO something per item, no result  → forEach
//   want SAME number of items, changed        → map
//   want FEWER items (keep some)              → filter
//   want ONE value (sum, object, string...)   → reduce
//   want map but each item gives 0..n items   → flatMap
// =====================================================================

const log = (label, value) => console.log(label.padEnd(32), value);

const users = [
  { id: 1, name: 'Shiv', age: 24, city: 'Delhi', skills: ['js', 'react'] },
  { id: 2, name: 'Asha', age: 17, city: 'Pune', skills: ['python'] },
  { id: 3, name: 'Ravi', age: 31, city: 'Delhi', skills: ['node', 'js'] },
  { id: 4, name: 'Meera', age: 22, city: 'Mumbai', skills: [] },
];

// =====================================================================
// 1. forEach — run a function for each element
// =====================================================================
// returns: undefined (always)
// use for: side effects (logging, pushing into another array, DOM updates)
console.log('\n=== 1. forEach ===');

users.forEach((u, i) => log(`  [${i}]`, u.name));

log('return value', [1, 2].forEach((x) => x * 2)); // undefined → can't chain

// Can't break / continue out of forEach. `return` only skips the current item
[1, 2, 3, 4].forEach((x) => {
  if (x === 2) return;          // acts like "continue"
  if (x > 3) return;            // no way to really "break"
  log('  forEach saw', x);      // 1, 3
});
// If you need to stop early → for...of with break, or some()/every()/find()
for (const x of [1, 2, 3, 4]) {
  if (x === 3) break;
  log('  for...of saw', x);     // 1, 2
}

// forEach does NOT wait for async callbacks
// [1,2,3].forEach(async (x) => await save(x))  → fires all 3, doesn't wait
// fix: for (const x of arr) await save(x)     (one by one)
//  or: await Promise.all(arr.map(save))        (all at once, wait for all)

// =====================================================================
// 2. map — transform every element, same length out
// =====================================================================
// returns: NEW array, same length
console.log('\n=== 2. map ===');

log('numbers ×2', [1, 2, 3].map((x) => x * 2));                // [2,4,6]
log('pluck names', users.map((u) => u.name));                  // ['Shiv',...]
log('with index', ['a', 'b'].map((ch, i) => `${i}:${ch}`));    // ['0:a','1:b']

// Returning an OBJECT from an arrow → wrap in ( )
log('to objects', [1, 2].map((x) => ({ value: x })));          // [{value:1},{value:2}]
log('WRONG: no ( )', [1, 2].map((x) => { value: x }));         // [undefined, undefined]
//                                       ^ { } is treated as a function body, `value:` as a label

// Update ONE item immutably (the React pattern)
const updated = users.map((u) => (u.id === 2 ? { ...u, age: 18 } : u));
log('update id 2', updated[1]);
log('original untouched', users[1].age);                       // 17

// map always gives same length — it can't skip. Returning nothing → undefined
log('map can\'t skip', [1, 2, 3].map((x) => { if (x !== 2) return x; })); // [1, undefined, 3]

// Gotcha: map(parseInt) → parseInt(value, index) → index used as radix
log("['10','10','10'].map(parseInt)", ['10', '10', '10'].map(parseInt)); // [10, NaN, 2]
log('fix: map(Number)', ['10', '10', '10'].map(Number));

// =====================================================================
// 3. filter — keep the elements where callback returns truthy
// =====================================================================
// returns: NEW array, length 0..n. Elements are the SAME objects (not copies).
console.log('\n=== 3. filter ===');

log('even numbers', [1, 2, 3, 4, 5, 6].filter((x) => x % 2 === 0));
log('adults', users.filter((u) => u.age >= 18).map((u) => u.name));
log('from Delhi', users.filter((u) => u.city === 'Delhi').map((u) => u.name));

// remove falsy values ('' 0 null undefined NaN false)
log('filter(Boolean)', [0, 'a', '', null, 'b', undefined, NaN, 3].filter(Boolean)); // ['a','b',3]

// remove one item by id (React delete)
log('remove id 3', users.filter((u) => u.id !== 3).map((u) => u.id)); // [1,2,4]

// remove duplicates — keep only the FIRST time each value appears
log('dedupe', [1, 2, 2, 3, 1].filter((x, i, arr) => arr.indexOf(x) === i)); // [1,2,3]

// search (case-insensitive) — the classic search-box filter
const query = 'SH';
log('search "SH"', users.filter((u) => u.name.toLowerCase().includes(query.toLowerCase())).map((u) => u.name));

// no match → empty array (not undefined, unlike find)
log('no match', users.filter((u) => u.age > 100));  // []

// =====================================================================
// 4. reduce — boil the array down to ONE value
// =====================================================================
// arr.reduce((acc, cur, index, array) => newAcc, initialValue)
//   acc  = the running result (starts as initialValue)
//   cur  = current element
//   you MUST return the new acc each time
// The "one value" can be anything: number, string, object, array, Map...
console.log('\n=== 4. reduce ===');

// step by step:  acc: 0 → 1 → 3 → 6 → 10
const sum = [1, 2, 3, 4].reduce((acc, cur) => {
  // console.log(acc, cur);   // uncomment to watch it
  return acc + cur;
}, 0);
log('sum', sum);                                                // 10

log('product', [1, 2, 3, 4].reduce((acc, x) => acc * x, 1));   // 24
log('max', [5, 9, 2].reduce((acc, x) => (x > acc ? x : acc)));  // 9
log('total age', users.reduce((acc, u) => acc + u.age, 0));     // 94
log('average age', users.reduce((acc, u) => acc + u.age, 0) / users.length);

// count occurrences → object
const count = ['a', 'b', 'a', 'c', 'a'].reduce((acc, ch) => {
  acc[ch] = (acc[ch] || 0) + 1;
  return acc;
}, {});
log('count', count);                                            // {a:3,b:1,c:1}

// group by a key (what Object.groupBy does)
const byCity = users.reduce((acc, u) => {
  (acc[u.city] ||= []).push(u.name);
  return acc;
}, {});
log('group by city', byCity);

// array → lookup object by id (fast O(1) access later)
const byId = users.reduce((acc, u) => ({ ...acc, [u.id]: u.name }), {});
log('index by id', byId);
// note: spreading acc every time copies it → O(n²) for big arrays.
// mutating acc (acc[u.id] = ...; return acc) is fine here, it's our own new object.

// flatten one level
log('flatten', [[1, 2], [3], [4, 5]].reduce((acc, arr) => acc.concat(arr), []));

// map + filter in ONE pass
const adultNames = users.reduce((acc, u) => {
  if (u.age >= 18) acc.push(u.name.toUpperCase());
  return acc;
}, []);
log('filter+map in one reduce', adultNames);

// run promises in sequence (one after another)
// await ids.reduce((p, id) => p.then(() => fetchUser(id)), Promise.resolve())

// pipe / compose functions
const pipe = (...fns) => (x) => fns.reduce((acc, fn) => fn(acc), x);
const addThenDouble = pipe((x) => x + 1, (x) => x * 2);
log('pipe(+1, ×2)(5)', addThenDouble(5));                       // 12

// --- initialValue: give it. Almost always. ---
// Without it: acc = arr[0], loop starts at index 1.
log('no init [1,2,3]', [1, 2, 3].reduce((a, b) => a + b));      // 6, works
try {
  [].reduce((a, b) => a + b);                                   // empty + no init
} catch (e) {
  log('no init on []', `${e.name}: ${e.message}`);
}
// and with objects it silently breaks: acc starts as an OBJECT, not a number
log('no init on objects', users.reduce((acc, u) => acc + u.age)); // "[object Object]173122" (object + 17 → string, then strings glue)

// forgot to return acc → acc becomes undefined on the next step
log('forgot return', [1, 2, 3].reduce((acc, x) => { acc + x; }, 0)); // undefined

// =====================================================================
// 5. reduceRight — same as reduce, but from the LAST element to the first
// =====================================================================
console.log('\n=== 5. reduceRight ===');

log('reduce  join', ['a', 'b', 'c'].reduce((acc, x) => acc + x, ''));      // 'abc'
log('reduceRight join', ['a', 'b', 'c'].reduceRight((acc, x) => acc + x, '')); // 'cba'

// compose = pipe but right-to-left (math style f(g(x)))
const compose = (...fns) => (x) => fns.reduceRight((acc, fn) => fn(acc), x);
log('compose(×2, +1)(5)', compose((x) => x * 2, (x) => x + 1)(5));        // (5+1)*2 = 12

// =====================================================================
// 6. flatMap — map, then flatten ONE level
// =====================================================================
// same as arr.map(fn).flat(1), but in one pass
console.log('\n=== 6. flatMap ===');

log('all skills', users.flatMap((u) => u.skills));               // ['js','react','python','node','js']
log('vs map (nested)', users.map((u) => u.skills));
log('unique skills', [...new Set(users.flatMap((u) => u.skills))]);

// return [] to DROP an item, [x] to keep, [x, y] to add more → map + filter together
log('drop odds, double evens', [1, 2, 3, 4].flatMap((x) => (x % 2 ? [] : [x * 2]))); // [4,8]
log('duplicate each', [1, 2].flatMap((x) => [x, x]));             // [1,1,2,2]
log('sentences → words', ['hello world', 'hi'].flatMap((s) => s.split(' ')));

// only ONE level deep
log('only 1 level', [1, 2].flatMap((x) => [[x]]));               // [[1],[2]]

// =====================================================================
// 7. CHAINING — real-world combos
// =====================================================================
console.log('\n=== 7. Chaining ===');

// "names of adults from Delhi, sorted, comma separated"
const result = users
  .filter((u) => u.age >= 18)
  .filter((u) => u.city === 'Delhi')
  .map((u) => u.name)
  .toSorted()
  .join(', ');
log('adults in Delhi', result);

// cart total
const cart = [
  { item: 'pen', price: 10, qty: 3 },
  { item: 'book', price: 200, qty: 1 },
  { item: 'bag', price: 800, qty: 0 },
];
const total = cart
  .filter((c) => c.qty > 0)
  .map((c) => c.price * c.qty)
  .reduce((acc, x) => acc + x, 0);
log('cart total', total);                                        // 230

// each chain step makes a new array + loops again.
// fine for normal sizes; for huge arrays one reduce / for loop is faster.

// =====================================================================
// 8. POLYFILLS — "write your own map/filter/reduce" (very common question)
// =====================================================================
// Rules they check: don't mutate, pass (el, i, arr), respect thisArg,
// skip holes, handle reduce's missing initialValue, throw like the real one.
console.log('\n=== 8. Polyfills ===');

Array.prototype.myForEach = function (cb, thisArg) {
  if (typeof cb !== 'function') throw new TypeError(cb + ' is not a function');
  for (let i = 0; i < this.length; i++) {
    if (i in this) cb.call(thisArg, this[i], i, this); // `i in this` skips holes
  }
};

Array.prototype.myMap = function (cb, thisArg) {
  if (typeof cb !== 'function') throw new TypeError(cb + ' is not a function');
  const out = new Array(this.length);
  for (let i = 0; i < this.length; i++) {
    if (i in this) out[i] = cb.call(thisArg, this[i], i, this);
  }
  return out;
};

Array.prototype.myFilter = function (cb, thisArg) {
  if (typeof cb !== 'function') throw new TypeError(cb + ' is not a function');
  const out = [];
  for (let i = 0; i < this.length; i++) {
    if (i in this && cb.call(thisArg, this[i], i, this)) out.push(this[i]);
  }
  return out;
};

Array.prototype.myReduce = function (cb, ...init) {
  if (typeof cb !== 'function') throw new TypeError(cb + ' is not a function');
  let i = 0;
  let acc;
  if (init.length > 0) {
    acc = init[0];                       // initialValue given (even if it's undefined)
  } else {
    while (i < this.length && !(i in this)) i++; // first real element
    if (i >= this.length) throw new TypeError('Reduce of empty array with no initial value');
    acc = this[i++];
  }
  for (; i < this.length; i++) {
    if (i in this) acc = cb(acc, this[i], i, this);
  }
  return acc;
};

Array.prototype.myFlatMap = function (cb, thisArg) {
  const out = [];
  for (let i = 0; i < this.length; i++) {
    if (!(i in this)) continue;
    const r = cb.call(thisArg, this[i], i, this);
    Array.isArray(r) ? out.push(...r) : out.push(r);
  }
  return out;
};

// check them against the real ones
const t = [1, 2, 3, 4];
log('myMap', t.myMap((x) => x * 10));
log('myFilter', t.myFilter((x) => x > 2));
log('myReduce', t.myReduce((a, x) => a + x, 0));
log('myReduce no init', t.myReduce((a, x) => a + x));
log('myFlatMap', t.myFlatMap((x) => [x, -x]));
let fe = 0;
t.myForEach((x) => (fe += x));
log('myForEach sum', fe);
log('myMap keeps holes', [1, , 3].myMap((x) => x * 2));       // [2, <1 empty item>, 6]
try { [].myReduce((a, b) => a + b); } catch (e) { log('myReduce on []', e.message); }
log('thisArg works', [1, 2].myMap(function (x) { return x * this.k; }, { k: 5 })); // [5,10]
// (thisArg is ignored by ARROW callbacks — arrows have no own `this`)

// clean up so we don't leave extra methods on every array
delete Array.prototype.myForEach;
delete Array.prototype.myMap;
delete Array.prototype.myFilter;
delete Array.prototype.myReduce;
delete Array.prototype.myFlatMap;

// =====================================================================
// 9. map vs forEach — the comparison question
// =====================================================================
//                     forEach            map
//   returns           undefined          new array (same length)
//   chainable         no                 yes
//   use for           side effects       transforming data
//   in React JSX      ❌ renders nothing  ✅ {items.map(i => <li key={i.id}>…)}
//   can break         no                 no
//   speed             ~same               ~same (don't pick on speed)
//
// map vs filter vs reduce: map changes items, filter removes items,
// reduce can do both (and more) — but use the specific one when it fits,
// it's easier to read.

// =====================================================================
// 10. PRACTICE — try these yourself (answers at the bottom, hidden)
// =====================================================================
// Q1. [1,2,3,4,5] → sum of squares of the odd numbers               → 35
// Q2. users → { Delhi: 2, Pune: 1, Mumbai: 1 }  (count per city)
// Q3. 'the cat and the hat' → most frequent word                    → 'the'
// Q4. [[1,2],[3,[4,5]]] → fully flat using reduce + recursion       → [1,2,3,4,5]
// Q5. users → names of people who know 'js', as "Shiv & Ravi"
// Q6. [3,1,4,1,5,9,2,6] → split into { even: [...], odd: [...] } using one reduce
// Q7. write your own myFind and mySome

console.log('\n=== 10. Practice answers ===');
log('Q1', [1, 2, 3, 4, 5].filter((x) => x % 2).map((x) => x * x).reduce((a, x) => a + x, 0));
log('Q2', users.reduce((acc, u) => ({ ...acc, [u.city]: (acc[u.city] || 0) + 1 }), {}));
const freq = 'the cat and the hat'.split(' ').reduce((acc, w) => ((acc[w] = (acc[w] || 0) + 1), acc), {});
log('Q3', Object.entries(freq).reduce((best, cur) => (cur[1] > best[1] ? cur : best))[0]);
const deepFlat = (arr) => arr.reduce((acc, x) => acc.concat(Array.isArray(x) ? deepFlat(x) : x), []);
log('Q4', deepFlat([[1, 2], [3, [4, 5]]]));
log('Q5', users.filter((u) => u.skills.includes('js')).map((u) => u.name).join(' & '));
log('Q6', [3, 1, 4, 1, 5, 9, 2, 6].reduce(
  (acc, x) => (acc[x % 2 ? 'odd' : 'even'].push(x), acc),
  { even: [], odd: [] },
));
const myFind = (arr, cb) => { for (let i = 0; i < arr.length; i++) if (cb(arr[i], i, arr)) return arr[i]; };
const mySome = (arr, cb) => { for (let i = 0; i < arr.length; i++) if (cb(arr[i], i, arr)) return true; return false; };
log('Q7 myFind', myFind(users, (u) => u.age > 30)?.name);
log('Q7 mySome', mySome([1, 2, 3], (x) => x > 2));
