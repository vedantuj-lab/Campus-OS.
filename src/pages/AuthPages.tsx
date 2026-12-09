import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, KeyRound, Lock, Mail, Shield, User as UserIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext.tsx';
import { apiClient } from '../lib/api.ts';
import type { UserRole } from '../types/campus.ts';

const loginSchema = z.object({
  email: z.string().email('Enter a valid institutional email address'),
  password: z.string().min(1, 'Password is required'),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['admin', 'faculty', 'student']),
  departmentId: z.string().min(1),
  adminPasscode: z.string().optional(),
});

const forgotSchema = z.object({
  email: z.string().email('Enter your registered email address'),
});

const resetSchema = z.object({
  code: z.string().min(4, 'Enter the verification code'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

export function LoginPage() {
  const { loginWithEmail, loginWithGoogle, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/app';
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    if (user) {
      navigate(from, { replace: true });
    }
  }, [user, from, navigate]);

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await loginWithEmail(values.email, values.password);
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Sign in failed. Verify your credentials.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await loginWithGoogle();
      navigate(from, { replace: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Sign in to CampusOS"
      subtitle="Access student success analytics, attendance intelligence, and faculty intervention workflows."
    >
      {errorMsg && (
        <div className="mb-4 p-3 rounded-lg bg-[#F43F5E]/15 border border-[#F43F5E]/35 text-xs text-[#FB7185]">
          {errorMsg}
        </div>
      )}

      <button
        type="button"
        disabled={submitting}
        onClick={handleGoogle}
        className="w-full py-2.5 px-4 rounded-lg border border-white/15 bg-[#111827] text-sm font-medium text-[#F8FAFC] hover:bg-white/[0.06] transition-colors flex items-center justify-center gap-2.5"
      >
        <Shield className="w-4 h-4 text-[#38BDF8]" />
        <span>Continue with Google (Firebase Auth)</span>
      </button>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-xs text-[#CBD5E1]">or sign in with JWT credentials</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
            Institutional Email
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="email"
              {...register('email')}
              placeholder="faculty@campusos.edu"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30 focus:border-[#8B5CF6]"
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-xs text-[#FB7185]">{errors.email.message}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-[#CBD5E1]">Password</label>
            <Link to="/forgot-password" className="text-xs text-[#38BDF8] hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="password"
              {...register('password')}
              placeholder="Enter password"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30 focus:border-[#8B5CF6]"
            />
          </div>
          {errors.password && (
            <p className="mt-1 text-xs text-[#FB7185]">{errors.password.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-lg bg-[#8B5CF6] text-white text-sm font-semibold hover:bg-[#7C3AED] transition-colors disabled:opacity-60"
        >
          {submitting ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-white/10 text-center text-xs text-[#CBD5E1]">
        New to CampusOS?{' '}
        <Link to="/register" className="font-semibold text-[#38BDF8] hover:underline">
          Create an account or claim Administrator access
        </Link>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { registerWithEmail, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bootstrap, setBootstrap] = useState<{ adminClaimed: boolean; hasEnvPasscode: boolean }>({
    adminClaimed: false,
    hasEnvPasscode: false,
  });

  useEffect(() => {
    apiClient
      .get<{ adminClaimed: boolean; hasEnvPasscode: boolean }>('/auth/bootstrap-status')
      .then((res) => setBootstrap(res.data))
      .catch(() => {});
  }, []);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'student',
      departmentId: 'dept_cse',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values: z.infer<typeof registerSchema>) => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await registerWithEmail({
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role as UserRole,
        departmentId: values.departmentId,
        adminPasscode: values.adminPasscode,
      });
      navigate('/app', { replace: true });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Registration failed.';
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create CampusOS Account"
      subtitle={
        !bootstrap.adminClaimed
          ? 'First-run setup: you may claim the Administrator workspace or register as Faculty or Student.'
          : 'Register with your institutional role to access CampusOS.'
      }
    >
      {errorMsg && (
        <div className="mb-4 p-3 rounded-lg bg-[#F43F5E]/15 border border-[#F43F5E]/35 text-xs text-[#FB7185]">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Full Name</label>
          <div className="relative">
            <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              {...register('name')}
              placeholder="Dr. Elena Rostova"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30 focus:border-[#8B5CF6]"
            />
          </div>
          {errors.name && <p className="mt-1 text-xs text-[#FB7185]">{errors.name.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Email</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="email"
              {...register('email')}
              placeholder="name@campusos.edu"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30 focus:border-[#8B5CF6]"
            />
          </div>
          {errors.email && <p className="mt-1 text-xs text-[#FB7185]">{errors.email.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Role</label>
            <select
              {...register('role')}
              className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30 focus:border-[#8B5CF6]"
            >
              <option value="student">Student</option>
              <option value="faculty">Faculty</option>
              <option value="admin">
                Administrator {!bootstrap.adminClaimed ? '(Claim First-Run)' : ''}
              </option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Department</label>
            <select
              {...register('departmentId')}
              className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30 focus:border-[#8B5CF6]"
            >
              <option value="dept_cse">CSE</option>
              <option value="dept_ece">ECE</option>
              <option value="dept_mech">MECH</option>
              <option value="dept_bio">BIO</option>
              <option value="dept_fin">FIN</option>
            </select>
          </div>
        </div>

        {selectedRole === 'admin' && bootstrap.hasEnvPasscode && (
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
              Administrator Passcode
            </label>
            <input
              type="password"
              {...register('adminPasscode')}
              placeholder="Enter institutional passcode"
              className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30 focus:border-[#8B5CF6]"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
            Password (min 8 chars)
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="password"
              {...register('password')}
              placeholder="Create secure password"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30 focus:border-[#8B5CF6]"
            />
          </div>
          {errors.password && (
            <p className="mt-1 text-xs text-[#FB7185]">{errors.password.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-lg bg-[#8B5CF6] text-white text-sm font-semibold hover:bg-[#7C3AED] transition-colors disabled:opacity-60"
        >
          {submitting ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      <div className="mt-4">
        <button
          type="button"
          disabled={submitting}
          onClick={async () => {
            setErrorMsg('');
            try {
              await loginWithGoogle(selectedRole as UserRole);
              navigate('/app', { replace: true });
            } catch (err: unknown) {
              setErrorMsg(err instanceof Error ? err.message : 'Google sign-up failed.');
            }
          }}
          className="w-full py-2 px-4 rounded-lg border border-white/15 bg-[#111827] text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors"
        >
          Or continue with Google (Firebase Auth)
        </button>
      </div>

      <div className="mt-6 pt-5 border-t border-white/10 text-center text-xs text-[#CBD5E1]">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[#38BDF8] hover:underline">
          Sign in
        </Link>
      </div>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [previewCode, setPreviewCode] = useState<string | undefined>();
  const [errorMsg, setErrorMsg] = useState('');

  const reqForm = useForm<z.infer<typeof forgotSchema>>({
    resolver: zodResolver(forgotSchema),
  });
  const resetForm = useForm<z.infer<typeof resetSchema>>({
    resolver: zodResolver(resetSchema),
  });

  const handleRequest = async (values: z.infer<typeof forgotSchema>) => {
    setErrorMsg('');
    try {
      const { data } = await apiClient.post<{ previewResetCode?: string }>(
        '/auth/forgot-password',
        values
      );
      setEmail(values.email);
      setPreviewCode(data.previewResetCode);
      setStep('reset');
    } catch {
      setErrorMsg('Unable to process password reset request.');
    }
  };

  const handleReset = async (values: z.infer<typeof resetSchema>) => {
    setErrorMsg('');
    try {
      await apiClient.post('/auth/reset-password', {
        email,
        code: values.code,
        newPassword: values.newPassword,
      });
      setStep('done');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Reset failed.';
      setErrorMsg(msg);
    }
  };

  return (
    <AuthShell
      title="Reset Password"
      subtitle="Verify your institutional email to set a new CampusOS password."
    >
      {errorMsg && (
        <div className="mb-4 p-3 rounded-lg bg-[#F43F5E]/15 border border-[#F43F5E]/35 text-xs text-[#FB7185]">
          {errorMsg}
        </div>
      )}

      {step === 'request' && (
        <form onSubmit={reqForm.handleSubmit(handleRequest)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">Email</label>
            <input
              type="email"
              {...reqForm.register('email')}
              placeholder="you@campusos.edu"
              className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]/30 focus:border-[#8B5CF6]"
            />
            {reqForm.formState.errors.email && (
              <p className="mt-1 text-xs text-[#FB7185]">
                {reqForm.formState.errors.email.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-lg bg-[#8B5CF6] text-white text-sm font-semibold hover:bg-[#7C3AED] transition-colors"
          >
            Issue Verification Code
          </button>
        </form>
      )}

      {step === 'reset' && (
        <form onSubmit={resetForm.handleSubmit(handleReset)} className="space-y-4">
          {previewCode && (
            <div className="p-3 rounded-lg bg-[#38BDF8]/10 border border-[#38BDF8]/30 text-xs text-[#38BDF8]">
              Development Verification Code:{' '}
              <span className="font-mono font-semibold text-[#F8FAFC]">{previewCode}</span>
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
              Verification Code
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                {...resetForm.register('code')}
                placeholder="6-character code"
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
              New Password
            </label>
            <input
              type="password"
              {...resetForm.register('newPassword')}
              placeholder="Minimum 8 characters"
              className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-lg bg-[#8B5CF6] text-white text-sm font-semibold hover:bg-[#7C3AED] transition-colors"
          >
            Update Password
          </button>
        </form>
      )}

      {step === 'done' && (
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-[#10B981]/15 border border-[#10B981]/30 text-sm text-[#34D399]">
            Your password has been updated cleanly.
          </div>
          <Link
            to="/login"
            className="block w-full text-center py-2.5 px-4 rounded-lg bg-[#8B5CF6] text-white text-sm font-semibold hover:bg-[#7C3AED]"
          >
            Return to Sign In
          </Link>
        </div>
      )}

      <div className="mt-6 pt-5 border-t border-white/10 text-center text-xs">
        <Link to="/login" className="text-[#CBD5E1] hover:text-[#F8FAFC]">
          Back to Sign In
        </Link>
      </div>
    </AuthShell>
  );
}

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen dark-command-canvas grid grid-cols-1 lg:grid-cols-12 text-[#F8FAFC]">
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#111827] border-r border-white/[0.08] overflow-hidden flex-col justify-between p-10">
        <img
          src="/src/assets/images/campus_research_commons_1796788888825.jpg"
          alt="University research commons"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0F1C] via-[#0A0F1C]/65 to-[#111827]/40" />
        <div className="relative z-10">
          <Link
            to="/"
            className="text-xl font-bold text-[#F8FAFC]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            CampusOS
          </Link>
        </div>
        <div className="relative z-10 text-[#F8FAFC]">
          <p className="text-xs font-semibold text-[#38BDF8]">Institutional Command Access</p>
          <h2 className="mt-2 text-2xl font-bold text-[#F8FAFC] leading-snug">
            One Platform for Student Success, Academic Operations and Institutional Intelligence.
          </h2>
          <p className="mt-3 text-sm text-[#CBD5E1] leading-relaxed">
            Role-scoped access for Administrators, Faculty Advisors, and Students.
          </p>
        </div>
      </div>

      <div className="lg:col-span-7 flex flex-col justify-center py-12 px-6">
        <div className="max-w-md w-full mx-auto">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to CampusOS</span>
          </Link>

          <div className="bg-[#161F33] border border-white/[0.08] rounded-xl p-8">
            <div
              className="text-lg font-bold tracking-tight text-[#F8FAFC] lg:hidden"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              CampusOS
            </div>
            <h1 className="mt-1 text-2xl font-bold text-[#F8FAFC]">{title}</h1>
            <p className="mt-1.5 text-sm text-[#CBD5E1] leading-relaxed mb-6">{subtitle}</p>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
