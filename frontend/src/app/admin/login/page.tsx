'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowLeft, Lock, Moon, Sun } from 'lucide-react';
import { apiClient } from '@/lib/api/client';
import { USE_MOCK_API } from '@/lib/api/config';
import { useI18n } from '@/lib/i18n/context';
import { useTheme } from '@/lib/theme/context';
import { useAdminLayout } from '@/components/admin/AdminLayoutClient';
import { Button, Input } from '@/components/ui/Primitives';

const loginSchema = z.object({
  email: z.string().trim().email('Valid email required.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function AdminLoginPage() {
  const router = useRouter();
  const layoutCtx = useAdminLayout();
  const { locale, toggleLocale, t } = useI18n();
  const { theme, mounted, toggleTheme } = useTheme();
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: USE_MOCK_API ? 'admin@tranngocminh.com' : '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginValues) => {
    setAuthError(null);
    try {
      await apiClient.adminLogin(values);
      await layoutCtx?.refreshSession();
      router.replace('/admin/dashboard');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg-secondary p-4">
      <div className="w-full max-w-md rounded-md border border-border-default bg-bg-primary p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-fg-muted transition-colors hover:text-fg-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.admin.backToSite}</span>
          </Link>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleLocale}
              title={t.locale.switchLabel}
              className="h-7 rounded-md border border-border-default px-2 font-mono text-[10px] uppercase text-fg-secondary transition-colors hover:border-border-strong hover:text-fg-primary"
            >
              {locale.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              title={t.theme.toggle}
              aria-label={t.theme.toggle}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-border-default text-fg-secondary transition-colors hover:border-border-strong hover:text-fg-primary"
            >
              {mounted && theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        <div className="mt-6">
          <p className="mono-label">{t.admin.login.eyebrow}</p>
          <h1 className="mt-2 font-display text-2xl font-semibold text-fg-primary">
            {t.admin.login.title}
          </h1>
          <p className="mt-1.5 text-sm text-fg-secondary">{t.admin.login.subtitle}</p>
        </div>

        {USE_MOCK_API && (
          <div className="mt-5 rounded-sm border border-border-default bg-bg-secondary p-3.5 font-mono text-[11px] leading-relaxed text-fg-secondary">
            {t.admin.login.devHint}
          </div>
        )}

        {authError && (
          <div
            role="alert"
            className="mt-5 flex items-center gap-2 rounded-sm border border-border-strong bg-bg-secondary p-3 text-xs text-fg-primary"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="mb-1.5 block text-xs font-medium">
              {t.admin.login.email}
            </label>
            <Input
              id="admin-email"
              type="email"
              autoComplete="email"
              hasError={Boolean(errors.email)}
              {...register('email')}
            />
            {errors.email && <p className="mt-1 text-xs">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1.5 block text-xs font-medium">
              {t.admin.login.password}
            </label>
            <Input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              hasError={Boolean(errors.password)}
              {...register('password')}
            />
            {errors.password && <p className="mt-1 text-xs">{errors.password.message}</p>}
          </div>

          <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
            <Lock className="h-4 w-4" />
            <span>{isSubmitting ? t.admin.login.signingIn : t.admin.login.submit}</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
