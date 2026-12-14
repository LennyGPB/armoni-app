/** Textes de l'app (FR / EN). Courts : aller à l'essentiel. */
export const fr = {
  common: {
    retry: "Réessayer",
    error: "Une erreur est survenue. Réessaie.",
    offline: "Pas de connexion.",
  },
  auth: {
    tagline: "Ton second cerveau.\nDis-lui tout, il range.",
    apple: "Continuer avec Apple",
    google: "Continuer avec Google",
    or: "ou",
    email: "Email",
    password: "Mot de passe",
    signIn: "Se connecter",
    signUp: "Créer mon compte",
    toSignUp: "Pas de compte ? Inscris-toi",
    toSignIn: "Déjà un compte ? Connecte-toi",
    errors: {
      invalid_credentials: "Email ou mot de passe incorrect.",
      email_taken: "Cet email a déjà un compte.",
      weak_password: "8 caractères minimum.",
      invalid_email: "Email invalide.",
      rate_limited: "Trop d’essais. Attends une minute.",
      apple_not_configured: "La connexion Apple arrive bientôt.",
      google_not_configured: "La connexion Google arrive bientôt.",
      network: "Impossible de joindre Armoni. Vérifie ta connexion.",
      unknown: "Une erreur est survenue. Réessaie.",
    },
  },
  tabs: {
    home: "Accueil",
    modules: "Modules",
    dump: "Dis-moi tout",
    brain: "Mon cerveau",
    progress: "Progression",
  },
  home: {
    morning: "Bonjour",
    afternoon: "Bon après-midi",
    evening: "Bonsoir",
    today: "Aujourd’hui",
  },
  profile: { title: "Profil", signOut: "Se déconnecter" },
  placeholder: "Bientôt dans Armoni.",
};

export type Messages = typeof fr;

export const en: Messages = {
  common: {
    retry: "Retry",
    error: "Something went wrong. Try again.",
    offline: "No connection.",
  },
  auth: {
    tagline: "Your second brain.\nTell it everything, it sorts.",
    apple: "Continue with Apple",
    google: "Continue with Google",
    or: "or",
    email: "Email",
    password: "Password",
    signIn: "Sign in",
    signUp: "Create my account",
    toSignUp: "No account? Sign up",
    toSignIn: "Already have an account? Sign in",
    errors: {
      invalid_credentials: "Wrong email or password.",
      email_taken: "This email already has an account.",
      weak_password: "8 characters minimum.",
      invalid_email: "Invalid email.",
      rate_limited: "Too many attempts. Wait a minute.",
      apple_not_configured: "Sign in with Apple is coming soon.",
      google_not_configured: "Sign in with Google is coming soon.",
      network: "Can’t reach Armoni. Check your connection.",
      unknown: "Something went wrong. Try again.",
    },
  },
  tabs: {
    home: "Home",
    modules: "Modules",
    dump: "Tell me",
    brain: "My brain",
    progress: "Progress",
  },
  home: {
    morning: "Good morning",
    afternoon: "Good afternoon",
    evening: "Good evening",
    today: "Today",
  },
  profile: { title: "Profile", signOut: "Sign out" },
  placeholder: "Coming soon to Armoni.",
};
