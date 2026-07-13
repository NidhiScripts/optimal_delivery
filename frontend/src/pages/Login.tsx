import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, Key, Mail, RefreshCw } from 'lucide-react';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'CUSTOMER' | 'RIDER' | 'ADMIN'>('CUSTOMER');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    
    setError('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Login failed');
      }

      // Check role mismatch just for user experience safety, though DB owns it
      if (data.user.role !== role) {
        throw new Error(`This account is registered as a ${data.user.role.toLowerCase()}, not ${role.toLowerCase()}.`);
      }

      login(data.token, data.user);
      
      // Redirect based on role
      if (data.user.role === 'ADMIN') {
        navigate('/admin');
      } else if (data.user.role === 'RIDER') {
        navigate('/rider');
      } else {
        navigate('/customer');
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const autofill = (selectedRole: 'CUSTOMER' | 'RIDER' | 'ADMIN') => {
    setRole(selectedRole);
    if (selectedRole === 'CUSTOMER') {
      setEmail('customer@intelliroute.com');
      setPassword('password123');
    } else if (selectedRole === 'RIDER') {
      setEmail('rider@intelliroute.com');
      setPassword('password123');
    } else if (selectedRole === 'ADMIN') {
      setEmail('admin@intelliroute.com');
      setPassword('password123');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background ambient blobs */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-blue-600/20 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-purple-600/20 rounded-full blur-[120px]" />

      <div className="w-full max-w-md relative z-10">
        {/* App Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-blue-600/10 border border-blue-500/20 shadow-lg shadow-blue-500/5 mb-3">
            <Shield className="w-8 h-8 text-blue-500" />
          </div>
          <h1 className="heading-font text-3xl font-extrabold text-white tracking-tight">
            IntelliRoute <span className="text-blue-500">AI</span>
          </h1>
          <p className="text-slate-400 text-sm mt-2">
            AI-Powered Multi-Objective Smart Delivery Optimizer
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-slate-950/80 backdrop-blur-xl border border-slate-800/80 rounded-3xl p-8 shadow-2xl shadow-slate-950/50">
          <h2 className="text-xl font-bold text-white mb-6">Sign In</h2>

          {/* Role selector tab buttons */}
          <div className="grid grid-cols-3 gap-2 mb-6 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
            {(['CUSTOMER', 'RIDER', 'ADMIN'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => autofill(r)}
                className={`py-2 px-3 rounded-lg text-xs font-semibold tracking-wide transition-all duration-250 cursor-pointer text-center
                  ${role === r
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10'
                    : 'text-slate-400 hover:text-slate-200'
                  }`}
              >
                {r === 'RIDER' ? 'Rider' : r === 'CUSTOMER' ? 'Customer' : 'Admin'}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-start gap-2">
              <span className="font-semibold">Error:</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  placeholder="name@example.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Password</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                  <Key className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white tracking-wide shadow-lg shadow-blue-600/10 focus:outline-none transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          {/* Quick Setup Hint */}
          <div className="mt-6 pt-4 border-t border-slate-900 text-center">
            <p className="text-xs text-slate-500">
              Tip: Selecting a tab auto-populates demo credentials!
            </p>
          </div>

          <div className="mt-4 text-center">
            <span className="text-xs text-slate-400">Don't have an account? </span>
            <Link to="/register" className="text-xs text-blue-500 hover:text-blue-400 font-semibold transition-colors">
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
