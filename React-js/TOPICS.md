# JS + React — Interview Revision

## JavaScript

### Core
- [ ] `var` / `let` / `const`, scope, hoisting, TDZ
- [ ] Data types, `==` vs `===`, type coercion, truthy/falsy
- [ ] Primitive vs reference, shallow vs deep copy
- [ ] Closures (counter, `for` loop + `setTimeout` question)
- [x] `this` (normal fn vs arrow, `call` / `apply` / `bind`) → `04-this-call-apply-bind.js`
- [ ] Prototypes & prototype chain, `class`

### Arrays, objects, strings
- [x] Array methods → `01-array-methods.js`
- [x] map / filter / reduce + polyfills → `02-array-transform.js`
- [ ] Object methods (`keys`, `entries`, `assign`, `freeze`), destructuring, spread/rest
- [ ] Common string methods

### Async
- [x] Event loop (call stack, microtask vs macrotask queue), output-order questions → `03-async.js`
- [x] Callbacks → Promises → `async/await`
- [x] `Promise.all` / `allSettled` / `race` / `any`
- [x] Error handling with `try/catch` in async code

### Must-code questions
- [ ] Debounce & throttle
- [x] Polyfill: `bind`, `Promise.all` (in 04 and 03)
- [ ] Currying, memoize
- [ ] Flatten array / object, deep clone

## React

### Basics
- [ ] JSX, components, props vs state
- [ ] Virtual DOM, reconciliation, why `key` matters in lists
- [ ] Controlled vs uncontrolled inputs
- [ ] Conditional rendering, lifting state up

### Hooks
- [ ] `useState` (functional updates, immutable updates)
- [ ] `useEffect` (dependency array, cleanup, fetching data)
- [ ] `useRef`, `useContext`
- [ ] `useMemo` / `useCallback` / `React.memo` (when they actually help)
- [ ] Custom hooks (`useFetch`, `useDebounce`)
- [ ] Rules of hooks

### Beyond basics
- [ ] What causes a re-render
- [ ] Context API vs prop drilling (vs Redux / Zustand, one line each)
- [ ] React Router basics
- [ ] StrictMode double render, why

### Build these (machine-coding round)
- [ ] Counter, Todo (add / delete / toggle)
- [ ] Search with debounce + API fetch (loading / error states)
- [ ] Pagination or infinite scroll
- [ ] Modal / accordion / tabs
