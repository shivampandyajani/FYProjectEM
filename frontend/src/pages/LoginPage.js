import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ArrowRight, Eye, EyeOff, BarChart3, ShieldCheck } from 'lucide-react';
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
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-[55%] relative overflow-hidden bg-[#1A1D23]">
        <div className="absolute inset-0 opacity-[0.03]" style={{backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '32px 32px'}} />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-teal-500/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-violet-500/10 rounded-full blur-[120px]" />
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div />
          <div>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-white" strokeWidth={2} />
              </div>
              <span className="text-lg font-bold text-white/50" style={{ fontFamily: 'Outfit' }}>Workforce Analytics</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-white mb-5" style={{ fontFamily: 'Outfit' }}>
              Data-Driven<br />People Decisions.
            </h1>
            <p className="text-base text-white/40 max-w-md leading-relaxed">
              Predictive analytics, attrition modeling, and performance tracking — built for HR leaders who want clarity, not complexity.
            </p>
            <div className="mt-10 flex gap-6">
              {[
                { val: '1,470', label: 'Employees Tracked' },
                { val: '84.3%', label: 'Model Accuracy' },
                { val: '3 ML', label: 'Models Running' },
              ].map(s => (
                <div key={s.label}>
                  <p className="text-xl font-bold text-teal-400" style={{ fontFamily: 'Outfit' }}>{s.val}</p>
                  <p className="text-xs text-white/30 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-white/20">Internal Use Only &middot; Confidential</p>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 bg-[#F5F5F0]">
        <div className="w-full max-w-[380px] animate-fade-up">
          <div className="lg:hidden flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center">
              <BarChart3 className="w-4.5 h-4.5 text-white" />
            </div>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-[#1A1D23] mb-1" style={{ fontFamily: 'Outfit' }}>Sign in</h2>
          <p className="text-sm text-[#9DA1A9] mb-7">Access your analytics dashboard</p>

          {/* Role Tabs */}
          <div className="flex gap-2 mb-6 p-1 bg-white/60 rounded-xl">
            <button
              data-testid="tab-manager"
              onClick={() => fillDemo('manager')}
              className={`flex-1 py-2.5 px-4 rounded-lg text-[13px] font-semibold transition-all duration-200 ${
                activeTab === 'manager'
                  ? 'bg-[#1A1D23] text-white shadow-md'
                  : 'text-[#7A7D85] hover:text-[#1A1D23]'
              }`}
            >
              Manager
            </button>
            <button
              data-testid="tab-employee"
              onClick={() => fillDemo('employee')}
              className={`flex-1 py-2.5 px-4 rounded-lg text-[13px] font-semibold transition-all duration-200 ${
                activeTab === 'employee'
                  ? 'bg-[#1A1D23] text-white shadow-md'
                  : 'text-[#7A7D85] hover:text-[#1A1D23]'
              }`}
            >
              Employee
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="username" className="text-[11px] font-semibold text-[#7A7D85] uppercase tracking-[0.06em]">
                {activeTab === 'manager' ? 'Username' : 'Employee ID'}
              </Label>
              <Input
                id="username"
                data-testid="login-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={activeTab === 'manager' ? 'Enter username' : 'Enter your employee number'}
                className="h-11 bg-white border-[#E5E5E0] focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 rounded-lg text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-[11px] font-semibold text-[#7A7D85] uppercase tracking-[0.06em]">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  data-testid="login-password"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="h-11 bg-white border-[#E5E5E0] focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 rounded-lg pr-10 text-sm"
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9DA1A9] hover:text-[#5A5D65] transition-colors">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg" data-testid="login-error">{error}</p>}

            <Button
              type="submit"
              data-testid="login-submit-btn"
              disabled={loading || !username || !password}
              className="w-full h-11 bg-gradient-to-r from-teal-600 to-teal-500 hover:from-teal-700 hover:to-teal-600 text-white font-semibold text-sm rounded-lg shadow-lg shadow-teal-500/20 transition-all duration-200"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              {!loading && <ArrowRight className="w-4 h-4 ml-2" />}
            </Button>
          </form>

          <div className="mt-6 p-4 bg-white/60 rounded-xl">
            <div className="flex items-center gap-1.5 mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
              <p className="text-[11px] font-semibold text-[#7A7D85] uppercase tracking-[0.04em]">Demo Access</p>
            </div>
            <div className="space-y-1 text-xs text-[#7A7D85]">
              <p><span className="font-semibold text-[#1A1D23]">Manager:</span> admin / admin123</p>
              <p><span className="font-semibold text-[#1A1D23]">Employee:</span> Employee# / emp123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
