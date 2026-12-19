// Who is playing. For the test build everyone is a guest with an id saved in this browser.
// Later signInWithGoogle() uses Firebase Auth (GoogleAuthProvider, signInWithPopup on the web,
// the native Google sign-in through Capacitor in the apps) and returns the same { uid, name, guest } shape.
const KEY = 'otaga-meadows-guest';

export function currentUser() {
  let uid = localStorage.getItem(KEY);
  if (!uid) { uid = 'guest-' + Math.random().toString(36).slice(2, 10); localStorage.setItem(KEY, uid); }
  return { uid, name: null, guest: true };
}
export async function signInWithGoogle() {
  throw new Error('Google sign-in comes with the Firebase build.');
}
