import { useState, useEffect } from 'react';
import { leaderboardAPI } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Trophy, Star, TrendingUp, Crown, Medal } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function TopCard({ emp, rank }) {
  const colors = [
    { ring: 'ring-amber-400', accent: 'from-amber-50 to-orange-50', badge: 'bg-amber-100 text-amber-800', icon: Crown, iconColor: 'text-amber-500' },
    { ring: 'ring-slate-300', accent: 'from-slate-50 to-zinc-50', badge: 'bg-slate-100 text-slate-700', icon: Medal, iconColor: 'text-slate-400' },
    { ring: 'ring-orange-300', accent: 'from-orange-50 to-amber-50', badge: 'bg-orange-100 text-orange-800', icon: Medal, iconColor: 'text-orange-400' },
  ];
  const c = colors[rank];
  const navigate = useNavigate();

  return (
    <Card className={`bg-gradient-to-b ${c.accent} border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] transition-all duration-300 cursor-pointer`}
      onClick={() => navigate(`/employee/${emp.employee_number}`)}>
      <CardContent className="p-5 text-center">
        <div className="relative inline-flex items-center justify-center w-14 h-14 rounded-full bg-white ring-2 ${c.ring} mb-3 shadow-sm">
          <span className="text-[15px] font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{emp.employee_number}</span>
          <div className={`absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full ${c.badge} flex items-center justify-center shadow-sm`}>
            <c.icon className={`w-3 h-3 ${c.iconColor}`} />
          </div>
        </div>
        <p className="text-[13px] font-bold text-[#1A1D23] mb-0.5" style={{ fontFamily: 'Outfit' }}>Employee #{emp.employee_number}</p>
        <p className="text-[11px] text-[#7A7D85] mb-3">{emp.job_role}</p>
        <div className="flex items-center justify-center gap-1 mb-1">
          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
          <span className="text-lg font-extrabold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{emp.performance_score.toFixed(2)}</span>
        </div>
        <p className="text-[10px] text-[#9DA1A9] uppercase tracking-wide">Composite Score</p>
        <div className="mt-3 flex items-center justify-center gap-2 text-[11px] text-[#9DA1A9]">
          <span>{emp.department}</span>
          <span className="w-1 h-1 rounded-full bg-[#C4C9D2]" />
          <span>L{emp.job_level}</span>
          <span className="w-1 h-1 rounded-full bg-[#C4C9D2]" />
          <span>${emp.monthly_income.toLocaleString()}/mo</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function LeaderboardPage() {
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, isManager } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { leaderboardAPI.get().then(r => { setLeaders(r.data); setLoading(false); }); }, []);

  if (loading) return <div className="flex items-center justify-center h-[60vh]"><div className="w-7 h-7 border-[2.5px] border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;

  const top3 = leaders.slice(0, 3);
  const rest = leaders.slice(3);
  const myRank = !isManager ? leaders.findIndex(l => l.employee_number === user?.employee_number) : -1;

  return (
    <div data-testid="leaderboard-page">
      <div className="flex items-center gap-3 mb-7">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-400/20">
          <Trophy className="w-5 h-5 text-white" strokeWidth={2} />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>Top Performers</h1>
          <p className="text-sm text-[#9DA1A9]">Recognizing excellence across the organization</p>
        </div>
      </div>

      {myRank >= 0 && (
        <Card className="bg-[#1A1D23] mb-6 border-0 rounded-xl animate-fade-up overflow-hidden">
          <CardContent className="p-5 flex items-center justify-between relative">
            <div className="absolute top-0 right-0 w-48 h-48 bg-teal-500/10 rounded-full blur-[60px]" />
            <div className="flex items-center gap-3 relative z-10">
              <div className="w-10 h-10 rounded-xl bg-teal-500/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-teal-400" />
              </div>
              <div>
                <p className="text-[12px] font-medium text-white/50">Your Position</p>
                <p className="text-xl font-extrabold text-white" style={{ fontFamily: 'Outfit' }}>Ranked #{myRank + 1} <span className="text-white/30 text-sm font-normal">of {leaders.length}</span></p>
              </div>
            </div>
            <div className="text-right relative z-10">
              <p className="text-[12px] text-white/50">Your Score</p>
              <p className="text-xl font-extrabold text-teal-400" style={{ fontFamily: 'Outfit' }}>{leaders[myRank].performance_score.toFixed(2)}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top 3 Podium */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {top3.map((emp, i) => <TopCard key={emp.employee_number} emp={emp} rank={i} />)}
      </div>

      {/* Rest */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '120ms' }}>
        <CardContent className="p-0">
          <div className="divide-y divide-[#ECECEA]">
            {rest.map((emp) => {
              const isMe = emp.employee_number === user?.employee_number;
              return (
                <div key={emp.employee_number} data-testid={`leaderboard-row-${emp.rank}`}
                  className={`flex items-center gap-4 px-5 py-3 hover:bg-teal-50/30 transition-colors duration-150 cursor-pointer ${isMe ? 'bg-teal-50/40' : ''}`}
                  onClick={() => isManager ? navigate(`/employee/${emp.employee_number}`) : null}>
                  <span className="w-8 text-[13px] font-bold text-[#C4C9D2] text-center">{emp.rank}</span>
                  <div className="w-9 h-9 rounded-lg bg-[#F5F5F0] flex items-center justify-center shrink-0">
                    <span className="text-[11px] font-bold text-[#5A5D65]">{emp.employee_number}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-[#1A1D23] truncate">
                      Employee #{emp.employee_number}
                      {isMe && <Badge className="ml-2 bg-teal-50 text-teal-700 border-teal-200/50 text-[10px]">You</Badge>}
                    </p>
                    <p className="text-[11px] text-[#9DA1A9]">{emp.job_role} &middot; {emp.department}</p>
                  </div>
                  <div className="flex items-center gap-5 shrink-0">
                    <div className="text-right">
                      <p className="text-[10px] text-[#C4C9D2] uppercase">Rating</p>
                      <div className="flex gap-0.5 justify-end">{[1,2,3,4].map(i => <div key={i} className={`w-1.5 h-4 rounded-sm ${i <= emp.performance_rating ? 'bg-teal-500' : 'bg-[#E5E5E0]'}`} />)}</div>
                    </div>
                    <div className="text-right w-14">
                      <p className="text-[10px] text-[#C4C9D2] uppercase">Score</p>
                      <p className="text-[14px] font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{emp.performance_score.toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
