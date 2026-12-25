import { useState } from 'react';
import {
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
} from 'firebase/auth';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { isValidEmail, isValidUsername, evaluateSlidingWindowRateLimit } from '../utils/voidcoreLogic';
import type { Language, PageRoute } from '../types';

const FIREBASE_PROVIDERS_URL =
  'https://console.firebase.google.com/project/gen-lang-client-0716377160/authentication/providers';
const FIREBASE_SETTINGS_URL =
  'https://console.firebase.google.com/project/gen-lang-client-0716377160/authentication/settings';

type AuthNoticeKind = 'email-disabled' | 'unauthorized-domain' | null;

interface AuthViewsProps {
  mode: 'login' | 'register' | 'forgot-password';
  language: Language;
  onNavigate: (route: PageRoute) => void;
  onAuthenticated: (extra?: { username?: string; acceptedTerms?: boolean; acceptedPrivacy?: boolean; ageConfirmed?: boolean }) => Promise<void>;
  onNotify: (msg: string) => void;
}

const COPY = {
  en: {
    loginTitle: 'Sign in to VOIDCORE',
    registerTitle: 'Create Account',
    resetTitle: 'Reset Password',
    loginSub: 'Access your software library, publications, services, games, and community threads.',
    registerSub: 'Join independent developers building software, services, and games.',
    resetSub: 'Enter your registered email to receive a password reset link.',
    googleBtn: 'Continue with Google',
    googleHint: 'Instant sign-in via Firebase Google Auth — works right now with automatic email verification.',
    orEmail: 'or with email',
    usernameLabel: 'Username',
    usernamePlaceholder: 'e.g. alex_dev',
    emailLabel: 'Email',
    emailPlaceholder: 'developer@domain.com',
    passwordLabel: 'Password',
    confirmPasswordLabel: 'Confirm Password',
    agreePrefix: 'I agree to the',
    terms: 'Terms of Service',
    privacy: 'Privacy Policy',
    ageConfirm: 'I confirm I meet the applicable minimum age requirement.',
    processing: 'Processing...',
    signInBtn: 'Sign In',
    createBtn: 'Create Account',
    sendResetBtn: 'Send Reset Link',
    forgotLink: 'Forgot password?',
    createLink: 'Create account',
    haveAccount: 'Already have an account? Sign in',
    signedInToast: 'Signed in successfully.',
    welcomeToast: 'Welcome back to VOIDCORE.',
    createdToast: 'Account created. Verification email sent.',
    resetSent: 'Password reset email dispatched if the account exists.',
    rateLimit: (sec: number) => `Too many attempts. Please wait ${sec} seconds before trying again.`,
    invalidEmail: 'Please enter a valid email address.',
    invalidUsername: 'Username must be 3–32 characters using letters, numbers, hyphens, or underscores.',
    shortPassword: 'Password must be at least 8 characters long.',
    passwordMismatch: 'Passwords do not match.',
    mustAccept: 'You must accept the Terms of Service, Privacy Policy, and age requirement.',
    emailInUse: 'That email address is already registered.',
    invalidCred: 'Invalid email or password.',
    weakPassword: 'Password must be at least 6 characters long.',
    tooManyReq: 'Too many requests. Please try again later.',
    popupClosed: 'Google sign-in window was closed before completing.',
    popupBlocked: 'Sign-in popup was blocked by your browser. Allow popups for this site and try again.',
    networkError: 'Network error while contacting Firebase. Check your connection and try again.',
    googleFailed: 'Google sign-in was cancelled or blocked.',
    emailDisabledTitle: 'Email/Password sign-in is disabled in Firebase Console',
    emailDisabledDesc:
      'This is a setting inside your Firebase project (not a bug in the site). Google Sign-In is active right now, or you can enable Email/Password in 30 seconds:',
    emailDisabledSteps: [
      'Open Firebase Console → Authentication → Sign-in method.',
      'Click "Email/Password", toggle "Enable" on, and click "Save".',
      'Return here and sign in or create your account with email.',
    ],
    openProvidersBtn: 'Open Firebase Sign-in Method',
    signInGoogleNowBtn: 'Sign in with Google instead',
    domainTitle: 'This domain is not authorized in Firebase yet',
    domainDesc:
      'When hosting on a custom domain (such as Netlify or InfinityFree), add the domain inside Firebase Console → Authentication → Settings → Authorized domains.',
    openSettingsBtn: 'Open Firebase Authorized Domains',
  },
  ru: {
    loginTitle: 'Вход в VOIDCORE',
    registerTitle: 'Создание аккаунта',
    resetTitle: 'Сброс пароля',
    loginSub: 'Доступ к библиотеке программ, публикациям, услугам, играм и форуму.',
    registerSub: 'Присоединяйтесь к разработчикам программ, услуг и игр.',
    resetSub: 'Введите email от аккаунта, чтобы получить ссылку для сброса пароля.',
    googleBtn: 'Войти через Google',
    googleHint: 'Работает сразу без дополнительной настройки. Email подтверждается автоматически.',
    orEmail: 'или по email',
    usernameLabel: 'Никнейм',
    usernamePlaceholder: 'например, alex_dev',
    emailLabel: 'Email',
    emailPlaceholder: 'developer@domain.com',
    passwordLabel: 'Пароль',
    confirmPasswordLabel: 'Подтвердите пароль',
    agreePrefix: 'Я принимаю',
    terms: 'Условия использования',
    privacy: 'Политику конфиденциальности',
    ageConfirm: 'Я подтверждаю соответствие минимальному возрасту.',
    processing: 'Выполняется...',
    signInBtn: 'Войти',
    createBtn: 'Создать аккаунт',
    sendResetBtn: 'Отправить ссылку',
    forgotLink: 'Забыли пароль?',
    createLink: 'Создать аккаунт',
    haveAccount: 'Уже есть аккаунт? Войти',
    signedInToast: 'Вы успешно вошли в аккаунт.',
    welcomeToast: 'С возвращением в VOIDCORE.',
    createdToast: 'Аккаунт создан. Письмо с подтверждением отправлено.',
    resetSent: 'Если аккаунт существует, письмо для сброса пароля отправлено.',
    rateLimit: (sec: number) => `Слишком много попыток. Подождите ${sec} сек. и попробуйте снова.`,
    invalidEmail: 'Введите корректный email адрес.',
    invalidUsername: 'Никнейм должен содержать 3–32 символа: латиницу, цифры, дефис или подчеркивание.',
    shortPassword: 'Пароль должен содержать минимум 8 символов.',
    passwordMismatch: 'Пароли не совпадают.',
    mustAccept: 'Необходимо принять Условия, Политику конфиденциальности и подтвердить возраст.',
    emailInUse: 'Этот email уже зарегистрирован.',
    invalidCred: 'Неверный email или пароль.',
    weakPassword: 'Пароль должен содержать минимум 6 символов.',
    tooManyReq: 'Слишком много запросов. Попробуйте позже.',
    popupClosed: 'Окно входа через Google было закрыто до завершения.',
    popupBlocked: 'Браузер заблокировал всплывающее окно входа. Разрешите всплывающие окна и попробуйте снова.',
    networkError: 'Ошибка сети при обращении к Firebase. Проверьте интернет и попробуйте снова.',
    googleFailed: 'Вход через Google был отменён или заблокирован.',
    emailDisabledTitle: 'Вход по Email и паролю отключён в Firebase Console',
    emailDisabledDesc:
      'Это не ошибка кода сайта, а выключенный переключатель в настройках вашего проекта Firebase. Вход через Google работает прямо сейчас, а Email/Пароль можно включить за 30 секунд:',
    emailDisabledSteps: [
      'Откройте Firebase Console → Authentication → Sign-in method.',
      'Нажмите «Email/Password», включите переключатель «Enable» и нажмите «Save».',
      'Вернитесь сюда и повторите регистрацию или вход по почте.',
    ],
    openProvidersBtn: 'Открыть настройки входа Firebase',
    signInGoogleNowBtn: 'Войти через Google сейчас',
    domainTitle: 'Этот домен ещё не добавлен в Firebase',
    domainDesc:
      'Если сайт открыт с собственного домена (например, Netlify или InfinityFree), добавьте его в Firebase Console → Authentication → Settings → Authorized domains.',
    openSettingsBtn: 'Открыть список доменов Firebase',
  },
  ka: {
    loginTitle: 'VOIDCORE-ში შესვლა',
    registerTitle: 'ანგარიშის შექმნა',
    resetTitle: 'პაროლის აღდგენა',
    loginSub: 'წვდომა პროგრამების ბიბლიოთეკაზე, პუბლიკაციებზე, სერვისებზე, თამაშებსა და ფორუმზე.',
    registerSub: 'შემოუერთდით პროგრამების, სერვისებისა და თამაშების დეველოპერებს.',
    resetSub: 'შეიყვანეთ ელფოსტა პაროლის აღდგენის ბმულის მისაღებად.',
    googleBtn: 'Google-ით გაგრძელება',
    googleHint: 'მუშაობს დაუყოვნებლივ დამატებითი კონფიგურაციის გარეშე.',
    orEmail: 'ან ელფოსტით',
    usernameLabel: 'მომხმარებლის სახელი',
    usernamePlaceholder: 'მაგ. alex_dev',
    emailLabel: 'ელფოსტა',
    emailPlaceholder: 'developer@domain.com',
    passwordLabel: 'პაროლი',
    confirmPasswordLabel: 'დაადასტურეთ პაროლი',
    agreePrefix: 'ვეთანხმები',
    terms: 'გამოყენების პირობებს',
    privacy: 'კონფიდენციალურობის პოლიტიკას',
    ageConfirm: 'ვადასტურებ მინიმალურ ასაკობრივ მოთხოვნას.',
    processing: 'მუშავდება...',
    signInBtn: 'შესვლა',
    createBtn: 'ანგარიშის შექმნა',
    sendResetBtn: 'ბმულის გაგზავნა',
    forgotLink: 'დაგავიწყდათ პაროლი?',
    createLink: 'ანგარიშის შექმნა',
    haveAccount: 'უკვე გაქვთ ანგარიში? შესვლა',
    signedInToast: 'წარმატებით შეხვედით.',
    welcomeToast: 'კეთილი იყოს დაბრუნება VOIDCORE-ში.',
    createdToast: 'ანგარიში შეიქმნა. დადასტურების წერილი გაიგზავნა.',
    resetSent: 'თუ ანგარიში არსებობს, აღდგენის წერილი გაიგზავნა.',
    rateLimit: (sec: number) => `ზედმეტად ბევრი მცდელობა. სცადეთ ${sec} წამში.`,
    invalidEmail: 'შეიყვანეთ სწორი ელფოსტა.',
    invalidUsername: 'მომხმარებლის სახელი უნდა იყოს 3–32 სიმბოლო.',
    shortPassword: 'პაროლი უნდა იყოს მინიმუმ 8 სიმბოლო.',
    passwordMismatch: 'პაროლები არ ემთხვევა.',
    mustAccept: 'უნდა დაეთანხმოთ პირობებს, კონფიდენციალურობას და ასაკობრივ მოთხოვნას.',
    emailInUse: 'ეს ელფოსტა უკვე რეგისტრირებულია.',
    invalidCred: 'არასწორი ელფოსტა ან პაროლი.',
    weakPassword: 'პაროლი უნდა იყოს მინიმუმ 6 სიმბოლო.',
    tooManyReq: 'ზედმეტად ბევრი მოთხოვნა. სცადეთ მოგვიანებით.',
    popupClosed: 'Google-ის შესვლის ფანჯარა დაიხურა.',
    popupBlocked: 'ბრაუზერმა დაბლოკა შესვლის ფანჯარა.',
    networkError: 'ქსელის შეცდომა Firebase-თან დაკავშირებისას.',
    googleFailed: 'Google-ით შესვლა გაუქმდა ან დაიბლოკა.',
    emailDisabledTitle: 'Email/Password შესვლა გამორთულია Firebase Console-ში',
    emailDisabledDesc:
      'ეს საიტის შეცდომა არ არის — Firebase პროექტში Email/Password გამორთულია. Google-ით შესვლა ახლავე მუშაობს:',
    emailDisabledSteps: [
      'გახსენით Firebase Console → Authentication → Sign-in method.',
      'აირჩიეთ «Email/Password», ჩართეთ «Enable» და დააჭირეთ «Save».',
      'დაბრუნდით და გააგრძელეთ ელფოსტით შესვლა.',
    ],
    openProvidersBtn: 'Firebase Sign-in Method-ის გახსნა',
    signInGoogleNowBtn: 'Google-ით შესვლა ახლავე',
    domainTitle: 'ეს დომენი არ არის დამატებული Firebase-ში',
    domainDesc:
      'საკუთარ დომენზე (მაგ. Netlify ან InfinityFree) ჰოსტინგისას დაამატეთ დომენი Firebase Console → Authentication → Settings → Authorized domains-ში.',
    openSettingsBtn: 'Firebase Authorized Domains-ის გახსნა',
  },
} as const;

export function AuthViews({ mode, language, onNavigate, onAuthenticated, onNotify }: AuthViewsProps) {
  const c = COPY[language];
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [confirmAge, setConfirmAge] = useState(false);
  const [error, setError] = useState('');
  const [noticeKind, setNoticeKind] = useState<AuthNoticeKind>(null);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const checkLocalRateLimit = (identifier: string): boolean => {
    try {
      const key = `voidcore_rl_${identifier.toLowerCase().slice(0, 80)}`;
      const raw = localStorage.getItem(key);
      const timestamps: number[] = raw ? JSON.parse(raw) : [];
      const { result, updatedTimestamps } = evaluateSlidingWindowRateLimit(
        Array.isArray(timestamps) ? timestamps : [],
        Date.now(),
        8,
        5 * 60 * 1000
      );
      localStorage.setItem(key, JSON.stringify(updatedTimestamps));
      if (!result.allowed) {
        setError(c.rateLimit(result.retryAfterSeconds));
        return false;
      }
    } catch {
      // Ignore storage errors
    }
    return true;
  };

  const checkRateLimit = async (identifier: string): Promise<boolean> => {
    if (import.meta.env.VITE_STATIC_HOST === 'true') {
      return checkLocalRateLimit(identifier);
    }
    try {
      const res = await fetch('/api/auth/rate-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      if (res.status === 429 && res.headers.get('content-type')?.includes('application/json')) {
        const data = await res.json();
        setError(c.rateLimit(data.retryAfterSeconds || 60));
        return false;
      }
      if (!res.ok) {
        return checkLocalRateLimit(identifier);
      }
      return true;
    } catch {
      return checkLocalRateLimit(identifier);
    }
  };

  const mapAuthError = (err: unknown): string => {
    const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
    const msg = err instanceof Error ? err.message : String(err);
    const combined = `${code} ${msg}`;

    if (combined.includes('operation-not-allowed')) {
      setNoticeKind('email-disabled');
      return '';
    }
    if (combined.includes('unauthorized-domain')) {
      setNoticeKind('unauthorized-domain');
      return '';
    }
    setNoticeKind(null);
    if (combined.includes('email-already-in-use')) return c.emailInUse;
    if (combined.includes('invalid-credential') || combined.includes('wrong-password') || combined.includes('user-not-found')) return c.invalidCred;
    if (combined.includes('invalid-email')) return c.invalidEmail;
    if (combined.includes('weak-password')) return c.weakPassword;
    if (combined.includes('too-many-requests')) return c.tooManyReq;
    if (combined.includes('popup-closed-by-user')) return c.popupClosed;
    if (combined.includes('popup-blocked')) return c.popupBlocked;
    if (combined.includes('network-request-failed')) return c.networkError;
    return msg || c.googleFailed;
  };

  const handleGoogle = async () => {
    setError('');
    setNoticeKind(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      await onAuthenticated({ acceptedTerms: true, acceptedPrivacy: true, ageConfirmed: true });
      onNotify(c.signedInToast);
      onNavigate('dashboard');
    } catch (err) {
      const mapped = mapAuthError(err);
      if (mapped) setError(mapped);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNoticeKind(null);
    setInfo('');

    if (mode === 'forgot-password') {
      if (!isValidEmail(email)) {
        setError(c.invalidEmail);
        return;
      }
      setBusy(true);
      try {
        await sendPasswordResetEmail(auth, email.trim());
        setInfo(c.resetSent);
      } catch (err) {
        const mapped = mapAuthError(err);
        if (mapped) setError(mapped);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!isValidEmail(email)) {
      setError(c.invalidEmail);
      return;
    }

    const allowed = await checkRateLimit(email);
    if (!allowed) return;

    if (mode === 'login') {
      setBusy(true);
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        await onAuthenticated();
        onNotify(c.welcomeToast);
        onNavigate('dashboard');
      } catch (err) {
        const mapped = mapAuthError(err);
        if (mapped) setError(mapped);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!isValidUsername(username)) {
      setError(c.invalidUsername);
      return;
    }
    if (password.length < 8) {
      setError(c.shortPassword);
      return;
    }
    if (password !== confirmPassword) {
      setError(c.passwordMismatch);
      return;
    }
    if (!acceptTerms || !acceptPrivacy || !confirmAge) {
      setError(c.mustAccept);
      return;
    }

    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: username.trim() });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-blocking
      }
      await onAuthenticated({
        username: username.trim(),
        acceptedTerms: true,
        acceptedPrivacy: true,
        ageConfirmed: true,
      });
      onNotify(c.createdToast);
      onNavigate('dashboard');
    } catch (err) {
      const mapped = mapAuthError(err);
      if (mapped) setError(mapped);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-5 py-16 md:py-24">
      <div className="vc-surface rounded-2xl p-7 md:p-8 space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#F1F5F9]">
            {mode === 'login' ? c.loginTitle : mode === 'register' ? c.registerTitle : c.resetTitle}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1.5">
            {mode === 'login' ? c.loginSub : mode === 'register' ? c.registerSub : c.resetSub}
          </p>
        </div>

        {mode !== 'forgot-password' && (
          <>
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleGoogle}
                disabled={busy}
                className="w-full py-2.5 px-4 text-sm font-medium text-[#0E1116] bg-[#F1F5F9] hover:bg-white rounded-lg transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2.5"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                {c.googleBtn}
              </button>
              <p className="text-[11px] text-[#94A3B8] text-center leading-relaxed">{c.googleHint}</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#94A3B8]">
              <div className="flex-1 h-px bg-white/[0.08]" />
              <span>{c.orEmail}</span>
              <div className="flex-1 h-px bg-white/[0.08]" />
            </div>
          </>
        )}

        {noticeKind === 'email-disabled' && (
          <div
            className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-3 text-xs text-[#F1F5F9]"
            role="alert"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-medium text-amber-200">{c.emailDisabledTitle}</p>
                <p className="text-[#D4D7DE] leading-relaxed">{c.emailDisabledDesc}</p>
              </div>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[#D4D7DE] pl-1 leading-relaxed">
              {c.emailDisabledSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <div className="flex flex-col gap-2 pt-1">
              <a
                href={FIREBASE_PROVIDERS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#151922] border border-white/[0.14] hover:border-white/30 text-[#F1F5F9] font-medium transition-colors"
              >
                {c.openProvidersBtn}
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
              <button
                type="button"
                onClick={handleGoogle}
                disabled={busy}
                className="w-full inline-flex items-center justify-center px-3.5 py-2.5 rounded-lg bg-[#F1F5F9] hover:bg-white text-[#0E1116] font-medium transition-colors cursor-pointer disabled:opacity-60"
              >
                {c.signInGoogleNowBtn}
              </button>
            </div>
          </div>
        )}

        {noticeKind === 'unauthorized-domain' && (
          <div
            className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-3 text-xs text-[#F1F5F9]"
            role="alert"
          >
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-medium text-amber-200">{c.domainTitle}</p>
                <p className="text-[#D4D7DE] leading-relaxed">{c.domainDesc}</p>
              </div>
            </div>
            <a
              href={FIREBASE_SETTINGS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#151922] border border-white/[0.14] hover:border-white/30 text-[#F1F5F9] font-medium transition-colors"
            >
              {c.openSettingsBtn}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-lg bg-[#7DD3FC]/10 border border-[#7DD3FC]/40 text-xs text-[#F1F5F9] leading-relaxed" role="alert">
            {error}
          </div>
        )}
        {info && (
          <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 leading-relaxed">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-user" className="block text-xs font-medium text-[#94A3B8] mb-1.5">{c.usernameLabel}</label>
              <input
                id="auth-user"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={c.usernamePlaceholder}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#94A3B8] mb-1.5">{c.emailLabel}</label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={c.emailPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
            />
          </div>

          {mode !== 'forgot-password' && (
            <div>
              <label htmlFor="auth-pass" className="block text-xs font-medium text-[#94A3B8] mb-1.5">{c.passwordLabel}</label>
              <input
                id="auth-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
              />
            </div>
          )}

          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="auth-confirm" className="block text-xs font-medium text-[#94A3B8] mb-1.5">{c.confirmPasswordLabel}</label>
                <input
                  id="auth-confirm"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#0E1116] border border-white/[0.1] rounded-lg text-[#F1F5F9]"
                />
              </div>

              <div className="space-y-2.5 pt-1 text-xs text-[#94A3B8]">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} className="mt-0.5 accent-[#7DD3FC]" />
                  <span>
                    {c.agreePrefix}{' '}
                    <button type="button" onClick={() => onNavigate('terms')} className="text-[#F1F5F9] underline cursor-pointer">
                      {c.terms}
                    </button>
                    .
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={acceptPrivacy} onChange={(e) => setAcceptPrivacy(e.target.checked)} className="mt-0.5 accent-[#7DD3FC]" />
                  <span>
                    {c.agreePrefix}{' '}
                    <button type="button" onClick={() => onNavigate('privacy')} className="text-[#F1F5F9] underline cursor-pointer">
                      {c.privacy}
                    </button>
                    .
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={confirmAge} onChange={(e) => setConfirmAge(e.target.checked)} className="mt-0.5 accent-[#7DD3FC]" />
                  <span>{c.ageConfirm}</span>
                </label>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {busy
              ? c.processing
              : mode === 'login'
              ? c.signInBtn
              : mode === 'register'
              ? c.createBtn
              : c.sendResetBtn}
          </button>
        </form>

        <div className="text-xs text-[#94A3B8] flex items-center justify-between pt-2 border-t border-white/[0.06]">
          {mode === 'login' ? (
            <>
              <button type="button" onClick={() => onNavigate('forgot-password')} className="hover:text-[#F1F5F9] cursor-pointer">
                {c.forgotLink}
              </button>
              <button type="button" onClick={() => onNavigate('register')} className="text-[#F1F5F9] font-medium cursor-pointer">
                {c.createLink}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => onNavigate('login')} className="text-[#F1F5F9] font-medium cursor-pointer">
              {c.haveAccount}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
