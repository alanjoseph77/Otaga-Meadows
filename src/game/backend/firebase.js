// Later: the same two calls as backend/local.js, backed by Firebase.
//
//   call(uid, name, args) -> httpsCallable(functions, name)(args)
//       Each entry of ACTIONS in ../actions.js becomes one Cloud Function. It runs the same code
//       inside a Firestore transaction on the documents it touches (players/{uid}, plots/{id},
//       inventory/{uid}, homes/{uid}, deeds/{no}, market/{...}); uid comes from request.auth, never
//       from the client. testCoins and testSkip are not deployed.
//   view(uid)  -> onSnapshot listeners on the player's own documents and the market,
//       turned into the same shape as view() in ../actions.js.
//
// Security rules: clients may read their own documents and the market; every write goes through
// Cloud Functions. See docs/game-structure.md.
export function createFirebaseBackend() {
  throw new Error('Firebase backend not built yet: use createLocalBackend() for the test build.');
}
