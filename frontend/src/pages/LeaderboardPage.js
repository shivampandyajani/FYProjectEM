import { useState, useEffect } from 'react';
import { leaderboardAPI } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Trophy, Medal, Star, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const MEDAL_COLORS = ['#D97706', '#64748B', '#B45309'];

function TopThreeCard({ emp, rank }) {
  const colors = [
    { bg: 'bg-amber-50 border-amber-200', badge: 'bg-amber-100 text-amber-800', icon: '1st' },
    { bg: 'bg-slate-50 border-slate-200', badge: 'bg-slate-100 text-slate-700', icon: '2nd' },
    { bg: 'bg-orange-50 border-orange-200', badge: 'bg-orange-100 text-orange-800', icon: '3rd' },
  ];
  const c = colors[rank] || colors[2];
  const navigate = useNavigate();

  return (
    <Card className={`${c.bg} border hover:-translate-y-[2px] hover:shadow-md transition-all duration-200 cursor-pointer`}
      onClick={() => navigate(`/employee/${emp.employee_number}`)}>
      <CardContent className="p-5 text-center">
        <div className="relative inline-flex items-center justify-center w-14 h-14 rounded-full bg-white border-2 border-slate-200 mb-3">
          <span className="text-lg font-bold text-slate-700" style={{ fontFamily: 'Manrope' }}>
            {emp.employee_number}
          </span>
          <div className={`absolute -top-1 -right-1 w-6 h-6 rounded-full ${c.badge} flex items-center justify-center`}>
            <span className="text-[10px] font-bold">{rank + 1}</span>
          </div>
        </div>
        <p className="text-sm font-semibold text-slate-800 mb-0.5">Employee #{emp.employee_number}</p>
        <p className="text-xs text-slate-500 mb-3">{emp.job_role}</p>
        <div className="flex items-center justify-center gap-1 mb-1">
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          <span className="text-lg font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>{emp.performance_score.toFixed(2)}</span>
        </div>
        <p className="text-xs text-slate-500">Performance Score</p>
        <div className="mt-3 flex items-center justify-center gap-3 text-xs text-slate-500">
          <span>{emp.department}</span>
          <span className="w-1 h-1 rounded-full bg-slate-300" />
          <span>L{emp.job_level}</span>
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

  useEffect(() => {
    leaderboardAPI.get().then(r => { setLeaders(r.data); setLoading(false); });
  }, []);

  if (loading) return <div className="flex items-center justify-center h-96"><div className="w-8 h-8 border-2 border-blue-900 border-t-transparent rounded-full animate-spin" /></div>;

  const top3 = leaders.slice(0, 3);
  const rest = leaders.slice(3);
  const myRank = !isManager ? leaders.findIndex(l => l.employee_number === user?.employee_number) : -1;

  return (
    <div data-testid="leaderboard-page">
      <div className="mb-6">
        <div className="flex items-center gap-2.5">
          <Trophy className="w-6 h-6 text-amber-500" />
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900" style={{ fontFamily: 'Manrope' }}>Top Performers</h1>
        </div>
        <p className="text-sm text-slate-500 mt-1">Recognizing outstanding performance across the organization</p>
      </div>

      {myRank >= 0 && (
        <Card className="bg-blue-900 text-white mb-6 animate-fade-up">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-white/80">Your Ranking</p>
                <p className="text-xl font-bold" style={{ fontFamily: 'Manrope' }}>#{myRank + 1} of {leaders.length}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-white/80">Score</p>
              <p className="text-xl font-bold" style={{ fontFamily: 'Manrope' }}>{leaders[myRank].performance_score.toFixed(2)}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top 3 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {top3.map((emp, i) => <TopThreeCard key={emp.employee_number} emp={emp} rank={i} />)}
      </div>

      {/* Rest */}
      <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '150ms' }}>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100">
            {rest.map((emp) => {
              const isMe = emp.employee_number === user?.employee_number;
              return (
                <div
                  key={emp.employee_number}
                  data-testid={`leaderboard-row-${emp.rank}`}
                  className={`flex items-center gap-4 px-5 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${isMe ? 'bg-blue-50/50' : ''}`}
                  onClick={() => isManager ? navigate(`/employee/${emp.employee_number}`) : null}
                >
                  <span className="w-8 text-sm font-semibold text-slate-400 text-center">#{emp.rank}</span>
                  <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                    <span className="text-xs font-semibold text-slate-600">{emp.employee_number}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">
                      Employee #{emp.employee_number}
                      {isMe && <Badge className="ml-2 bg-blue-100 text-blue-800 border-blue-200 text-[10px]">You</Badge>}
                    </p>
                    <p className="text-xs text-slate-500">{emp.job_role} &middot; {emp.department}</p>
                  </div>
                  <div className="flex items-center gap-4 text-right shrink-0">
                    <div>
                      <p className="text-xs text-slate-500">Rating</p>
                      <p className="text-sm font-semibold text-slate-800">{emp.performance_rating}/4</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Score</p>
                      <p className="text-sm font-bold text-blue-900">{emp.performance_score.toFixed(2)}</p>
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
