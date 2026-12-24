'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import styles from './login.module.css';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { t, language, setLanguage } = useLanguage();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch('/cuenglab/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success(t('login.success_msg'));
        router.push('/dashboard');
        router.refresh();
      } else {
        toast.error(data.error || t('login.fail_msg'));
      }
    } catch (error) {
      toast.error(t('login.error_msg'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative isolate flex min-h-dvh items-center overflow-hidden bg-neutral-950 p-5 text-white sm:p-10">
      <div
        aria-hidden
        className={cn(styles.bg, "absolute inset-0 -z-10 scale-125 bg-cover blur-2xl bg-center")}
      />
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[1fr_24rem]">
        <section className="drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)]">
          <p className="mb-4 text-base font-bold">CUENG LAB</p>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/80">Laboratory Material Management</p>
          <h1 className="text-3xl font-bold leading-snug lg:text-5xl lg:leading-snug">{t('login.title')}</h1>
        </section>

        <div className="w-full max-w-sm justify-self-center rounded-3xl border border-pink-200/50 bg-pink-400/25 p-8 shadow-2xl shadow-pink-500/20 backdrop-blur-2xl">
          <h2 className="mb-6 text-2xl font-bold">{t('login.btn_login')}</h2>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">{t('login.username')}</Label>
              <Input
                id="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                className="h-12 rounded-xl border-pink-100/40 bg-pink-100/15 px-4 text-white focus-visible:border-white focus-visible:ring-white/30"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t('login.password')}</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="h-12 rounded-xl border-pink-100/40 bg-pink-100/15 px-4 text-white focus-visible:border-white focus-visible:ring-white/30 pr-12"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={t('login.show_password')}
                  aria-pressed={showPassword}
                  className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-white/70 outline-none hover:text-white focus-visible:ring-3 focus-visible:ring-white/40"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" className="!mt-6 h-12 w-full rounded-xl bg-pink-100 text-base font-bold text-pink-900 hover:bg-pink-200 focus-visible:ring-white/50" disabled={loading}>
              {loading ? t('login.btn_logging_in') : t('login.btn_login')}
            </Button>
          </form>

          <div className="mt-6 flex justify-center gap-4 text-xs">
            {(['th', 'en'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                aria-pressed={language === lang}
                className={cn(
                  'py-1 underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-white/40',
                  language === lang ? 'font-semibold underline' : 'text-white/70 hover:text-white'
                )}
              >
                {lang === 'th' ? 'ไทย' : 'English'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
