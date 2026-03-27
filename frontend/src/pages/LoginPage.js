import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Activity, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [activeTab, setActiveTab] = useState('manager');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(username, password);
      if (data.role === 'manager') navigate('/dashboard');
      else navigate('/my-performance');
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role) => {
    if (role === 'manager') { setUsername('admin'); setPassword('admin123'); setActiveTab('manager'); }
    else { setUsername('1'); setPassword('emp123'); setActiveTab('employee'); }
  };

  return (
    <div className="min-h-screen flex" data-testid="login-page">
      {/* Left - Image */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-slate-900">
        <img
          src="https://images.unsplash.com/photo-1521202850558-0110494d0457?w=1200&q=80"
          alt="Architecture"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="relative z-10 flex flex-col justify-end p-12 text-white">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-white/20 backdrop-blur flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight" style={{ fontFamily: 'Manrope' }}>PerforML</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-tight mb-4" style={{ fontFamily: 'Manrope' }}>
            Workforce Intelligence.<br />Simplified.
          </h1>
          <p className="text-base text-white/70 max-w-md leading-relaxed">
            Advanced analytics and machine learning to understand, predict, and improve workforce performance. Built for HR leaders and managers.
          </p>
        </div>
      </div>

      {/* Right - Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-[#F8FAFC]">
        <div className="w-full max-w-md animate-fade-up">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-lg bg-blue-900 flex items-center justify-center">
              <Activity className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900" style={{ fontFamily: 'Manrope' }}>PerforML</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mb-1" style={{ fontFamily: 'Manrope' }}>Welcome back</h2>
          <p className="text-sm text-slate-500 mb-8">Sign in to access your analytics dashboard</p>

          {/* Role Tabs */}
          <div className="flex gap-2 mb-6">
            <button
              data-testid="tab-manager"
              onClick={() => fillDemo('manager')}
              className={`flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-all duration-200 ${
                activeTab === 'manager'
                  ? 'bg-blue-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Manager
            </button>
            <button
              data-testid="tab-employee"
              onClick={() => fillDemo('employee')}
              className={`flex-1 py-2.5 px-4 rounded-md text-sm font-medium transition-all duration-200 ${
                activeTab === 'employee'
                  ? 'bg-blue-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Employee
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
                {activeTab === 'manager' ? 'Username' : 'Employee ID'}
              </Label>
              <Input
                id="username"
                data-testid="login-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={activeTab === 'manager' ? 'Enter username' : 'Enter employee number'}
                className="h-11 bg-white border-slate-200 focus:ring-2 focus:ring-blue-900"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-xs font-semibold text-slate-700 uppercase tracking-wide">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  data-testid="login-password"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="h-11 bg-white border-slate-200 focus:ring-2 focus:ring-blue-900 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-md" data-testid="login-error">{error}</p>}

            <Button
              type="submit"
              data-testid="login-submit-btn"
              disabled={loading || !username || !password}
              className="w-full h-11 bg-blue-900 hover:bg-blue-800 text-white font-medium text-sm"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              {!loading && <ArrowRight className="w-4 h-4 ml-2" />}
            </Button>
          </form>

          <div className="mt-6 p-4 bg-white rounded-lg border border-slate-200">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Demo Credentials</p>
            <div className="space-y-1.5 text-xs text-slate-600">
              <p><span className="font-medium text-slate-800">Manager:</span> admin / admin123</p>
              <p><span className="font-medium text-slate-800">Employee:</span> Employee# / emp123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
