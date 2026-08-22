import { Lock, ShieldCheck, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';

interface FormData {
  username: string;
  password: string;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      await login(data.username.trim(), data.password);
      toast.success('Signed in successfully', {
        description: `Welcome, ${data.username}.`,
      });
      const next = params.get('next') || '/';
      navigate(next, { replace: true });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Invalid credentials';
      toast.error('Sign in failed', { description: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-surface-950 via-navy-950 to-surface-950 relative overflow-hidden">
      <div className="absolute inset-0 opacity-30"
           style={{
             background:
               'radial-gradient(1200px 600px at 10% -10%, rgba(59,130,246,0.15), transparent), radial-gradient(900px 500px at 110% 110%, rgba(139,92,246,0.12), transparent)',
           }} />
      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-glow mb-4">
            <ShieldCheck className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-100">SigScale OCS</h1>
          <p className="text-sm text-slate-400 mt-1">
            Sign in to the Charging System Portal
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="card p-6 space-y-5">
          <div>
            <label className="label">Username</label>
            <input
              type="text"
              autoFocus
              autoComplete="username"
              className="input"
              aria-invalid={!!errors.username}
              {...register('username', { required: 'Username is required' })}
            />
            {errors.username && (
              <p className="text-xs text-red-400 mt-1">{errors.username.message}</p>
            )}
          </div>
          <div>
            <label className="label">Password</label>
            <div className="relative">
              <input
                type="password"
                autoComplete="current-password"
                className="input pr-10"
                aria-invalid={!!errors.password}
                {...register('password', { required: 'Password is required' })}
              />
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            </div>
            {errors.password && (
              <p className="text-xs text-red-400 mt-1">{errors.password.message}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-2.5"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>

        <p className="text-center text-xs text-slate-500 mt-6">
          HTTP Basic Authentication &middot; Credentials stored server-side in inets mod_auth.
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
