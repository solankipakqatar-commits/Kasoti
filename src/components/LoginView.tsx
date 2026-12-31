import React, { useState } from 'react';
import { Eye, EyeOff, Lock, ArrowRight } from 'lucide-react';
import { ApiError, login } from '../lib/api';
import type { AppBootstrapPayload } from '../types/kasauti';

interface LoginViewProps {
  onSuccess: (payload: AppBootstrapPayload) => void;
}

const HERO_IMG = '/src/assets/images/kasauti_vault_hero_1798721003180.jpg';

export function LoginView({ onSuccess }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Please enter both your department email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await login(trimmedEmail, password, rememberMe);
      onSuccess(result.state);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen stage-backdrop grid grid-cols-1 lg:grid-cols-12 items-stretch">
      {/* Left: Auth Panel */}
      <div className="lg:col-span-5 flex flex-col justify-between px-6 sm:px-10 lg:px-14 py-10 lg:py-12 border-b lg:border-b-0 lg:border-r subtle-hairline bg-[#0B0E15]/90">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#D4A853]/15 border border-[#D4A853]/35 flex items-center justify-center text-[#E8C574]">
              <Lock className="w-4 h-4" />
            </div>
            <span className="font-display text-2xl font-semibold tracking-tight text-[#F5F1E8]">
              KASAUTI
            </span>
          </div>
          <p className="mt-2 text-sm text-[#9BA3B4]">
            Private Department Guessing Challenge
          </p>
        </div>

        <div className="my-12 max-w-md w-full mx-auto lg:mx-0">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F1E8] leading-tight [text-wrap:balance]">
            Step into the mystery room
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#9BA3B4]">
            Sign in with your authorized department account to join live rounds, ask questions, and crack the hidden name within 20 questions.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
            <div>
              <label
                htmlFor="kasauti-email"
                className="block text-sm font-medium text-[#E5DFD3] mb-2"
              >
                Email Address
              </label>
              <input
                id="kasauti-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="name@gmail.com"
                disabled={submitting}
                className="w-full h-12 px-4 rounded-xl bg-[#131722] border border-[#F5F1E8]/12 text-[#F5F1E8] placeholder:text-[#667085] text-sm focus:outline-none focus:border-[#D4A853] focus:ring-2 focus:ring-[#D4A853]/25 transition-colors disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="kasauti-password"
                className="block text-sm font-medium text-[#E5DFD3] mb-2"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="kasauti-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter your password"
                  disabled={submitting}
                  className="w-full h-12 pl-4 pr-12 rounded-xl bg-[#131722] border border-[#F5F1E8]/12 text-[#F5F1E8] placeholder:text-[#667085] text-sm focus:outline-none focus:border-[#D4A853] focus:ring-2 focus:ring-[#D4A853]/25 transition-colors disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#9BA3B4] hover:text-[#F5F1E8] hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A853]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <label className="inline-flex items-center gap-2.5 text-sm text-[#CBD0DC] select-none cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-[#F5F1E8]/25 bg-[#131722] accent-[#D4A853] focus:ring-2 focus:ring-[#D4A853]/40"
                />
                <span>Remember me</span>
              </label>
              <span className="text-xs text-[#7D8596]">Invite-only access</span>
            </div>

            {error && (
              <div
                role="alert"
                className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-400/30 text-sm text-rose-200 leading-snug"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 rounded-xl bg-[#D4A853] hover:bg-[#E8C574] text-[#090B10] font-semibold text-sm flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C574] focus-visible:ring-offset-2 focus-visible:ring-offset-[#090B10] disabled:opacity-60 whitespace-nowrap"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In to Kasauti'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </div>

        <div className="text-xs text-[#7D8596] flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>Eight authorized members</span>
          <span aria-hidden="true">·</span>
          <span>Public registration disabled</span>
        </div>
      </div>

      {/* Right: Studio Stage Visual */}
      <div className="lg:col-span-7 relative overflow-hidden min-h-[320px] lg:min-h-screen bg-[#0D1017] flex items-end">
        {!imgFailed ? (
          <img
            src={HERO_IMG}
            alt="Obsidian and brushed-gold Kasauti mystery lockbox illuminated by a warm studio spotlight"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_65%_45%,rgba(212,168,83,0.22),transparent_55%),linear-gradient(135deg,#0B0E15,#161B28)]" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#090B10] via-[#090B10]/45 to-[#090B10]/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090B10]/70 via-transparent to-transparent hidden lg:block" />

        <div className="relative z-10 p-8 sm:p-12 lg:p-14 max-w-2xl">
          <p className="text-xs font-medium text-[#E8C574] tracking-wider uppercase mb-3">
            One secret · Seven minds · Twenty questions
          </p>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#F5F1E8] leading-[1.12] [text-wrap:balance]">
            One hidden name holds the entire room hostage.
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#CBD0DC] leading-relaxed max-w-xl">
            Every round locks the secret safely on the server. Ask smart questions, decode the host’s answers together, and be the first to crack Kasauti before question twenty closes the vault.
          </p>
          <div className="mt-8 pt-6 border-t border-[#F5F1E8]/12 grid grid-cols-3 gap-6 max-w-lg">
            <div>
              <div className="font-mono-tabular text-2xl font-semibold text-[#E8C574]">08</div>
              <div className="text-xs text-[#9BA3B4] mt-1">Department players</div>
            </div>
            <div>
              <div className="font-mono-tabular text-2xl font-semibold text-[#F5F1E8]">20</div>
              <div className="text-xs text-[#9BA3B4] mt-1">Maximum questions</div>
            </div>
            <div>
              <div className="font-mono-tabular text-2xl font-semibold text-[#F5F1E8]">05</div>
              <div className="text-xs text-[#9BA3B4] mt-1">Host answer states</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
