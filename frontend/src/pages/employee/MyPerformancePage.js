import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { employeeAPI, leaderboardAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Progress } from '../../components/ui/progress';
import {
  Star, DollarSign, Clock, Briefcase, TrendingUp, Heart,
  Shield, AlertTriangle, ShieldAlert, Trophy, BarChart3
} from 'lucide-react';
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts';

const riskConfig = {
  Low: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Shield, label: 'Your position is stable' },
  Medium: { cls: 'bg-amber-50 text-amber-700 border-amber-200', icon: AlertTriangle, label: 'Some factors need attention' },
  High: { cls: 'bg-red-50 text-red-700 border-red-200', icon: ShieldAlert, label: 'Consider discussing with your manager' },
};

const satisfactionLabels = { 1: 'Low', 2: 'Medium', 3: 'High', 4: 'Very High' };

export default function MyPerformancePage() {
  const { user } = useAuth();
  const [emp, setEmp] = useState(null);
  const [myRank, setMyRank] = useState(null);
  const [totalRanked, setTotalRanked] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.employee_number) return;
    Promise.all([
      employeeAPI.get(user.employee_number),
      leaderboardAPI.get()
    ]).then(([empRes, lbRes]) => {
      setEmp(empRes.data);
      const leaders = lbRes.data;
      setTotalRanked(leaders.length);
      const idx = leaders.findIndex(l => l.employee_number === user.employee_number);
      setMyRank(idx >= 0 ? idx + 1 : null);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [user]);

  if (loading) return <div className="flex items-center justify-center h-96"><div className="w-8 h-8 border-2 border-blue-900 border-t-transparent rounded-full animate-spin" /></div>;
  if (!emp) return <div className="text-center py-20 text-slate-500">Could not load your profile</div>;

  const rc = riskConfig[emp.risk_level] || riskConfig.Low;
  const RiskIcon = rc.icon;

  const radarData = [
    { metric: 'Job Satisfaction', value: emp.job_satisfaction },
    { metric: 'Environment', value: emp.environment_satisfaction },
    { metric: 'Work-Life', value: emp.work_life_balance },
    { metric: 'Involvement', value: emp.job_involvement },
    { metric: 'Relationships', value: emp.relationship_satisfaction },
  ];

  const compData = emp.peer_comparison ? [
    { metric: 'Performance', you: emp.performance_rating, deptAvg: emp.peer_comparison.dept_avg_performance },
    { metric: 'Satisfaction', you: emp.job_satisfaction, deptAvg: emp.peer_comparison.dept_avg_satisfaction },
  ] : [];

  return (
    <div data-testid="my-performance-page">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900" style={{ fontFamily: 'Manrope' }}>My Performance</h1>
        <p className="text-sm text-slate-500 mt-1">Your personal performance dashboard and insights</p>
      </div>

      {/* Header Card */}
      <Card className="bg-white border border-slate-200 mb-6 animate-fade-up">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <div className="w-14 h-14 rounded-xl bg-blue-900 flex items-center justify-center shrink-0">
              <span className="text-lg font-bold text-white" style={{ fontFamily: 'Manrope' }}>{emp.employee_number}</span>
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold text-slate-900 mb-0.5" style={{ fontFamily: 'Manrope' }}>Employee #{emp.employee_number}</h2>
              <p className="text-sm text-slate-600">{emp.job_role} &middot; {emp.department} &middot; Level {emp.job_level}</p>
              <div className="flex flex-wrap gap-3 mt-3">
                <Badge className={`${rc.cls} text-xs font-medium gap-1`}>
                  <RiskIcon className="w-3 h-3" /> {rc.label}
                </Badge>
                {myRank && (
                  <Badge className="bg-amber-50 text-amber-800 border-amber-200 text-xs gap-1">
                    <Trophy className="w-3 h-3" /> Ranked #{myRank} of {totalRanked}
                  </Badge>
                )}
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500 mb-1">Your Rating</p>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4].map(i => (
                  <Star key={i} className={`w-5 h-5 ${i <= emp.performance_rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`} />
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { icon: DollarSign, label: 'Monthly Income', value: `$${emp.monthly_income.toLocaleString()}`, color: 'green' },
          { icon: TrendingUp, label: 'Last Salary Hike', value: `${emp.percent_salary_hike}%`, color: 'blue' },
          { icon: Clock, label: 'Company Tenure', value: `${emp.years_at_company} years`, color: 'slate' },
          { icon: Briefcase, label: 'Total Experience', value: `${emp.total_working_years} years`, color: 'amber' },
        ].map((stat, i) => (
          <Card key={stat.label} className={`bg-white border border-slate-200 animate-fade-up`} style={{ animationDelay: `${i * 50}ms` }}>
            <CardContent className="p-4">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${
                stat.color === 'green' ? 'bg-emerald-50 text-emerald-700' :
                stat.color === 'blue' ? 'bg-blue-50 text-blue-900' :
                stat.color === 'amber' ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-600'
              }`}>
                <stat.icon className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <p className="text-xs text-slate-500">{stat.label}</p>
              <p className="text-lg font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Satisfaction Radar */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '200ms' }}>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Your Satisfaction Profile</h3>
            <p className="text-xs text-slate-500 mb-3">How you rate across different workplace dimensions</p>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#E2E8F0" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: '#64748B' }} />
                <PolarRadiusAxis tick={{ fontSize: 9, fill: '#94A3B8' }} domain={[0, 4]} />
                <Radar dataKey="value" stroke="#1E3A8A" fill="#1E3A8A" fillOpacity={0.15} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Department Comparison */}
        {compData.length > 0 && (
          <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '250ms' }}>
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>You vs Department Average</h3>
              <p className="text-xs text-slate-500 mb-3">See how you compare with your peers</p>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={compData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} domain={[0, 4]} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} />
                  <Bar dataKey="you" fill="#1E3A8A" radius={[4, 4, 0, 0]} barSize={32} name="You" />
                  <Bar dataKey="deptAvg" fill="#93C5FD" radius={[4, 4, 0, 0]} barSize={32} name="Dept. Average" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Career Progress */}
      <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '300ms' }}>
        <CardContent className="p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-4" style={{ fontFamily: 'Manrope' }}>Career Progress</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Time in Current Role</span>
                  <span className="font-semibold text-slate-800">{emp.years_in_current_role} yrs</span>
                </div>
                <Progress value={(emp.years_in_current_role / Math.max(emp.years_at_company, 1)) * 100} className="h-1.5" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Since Last Promotion</span>
                  <span className="font-semibold text-slate-800">{emp.years_since_last_promotion} yrs</span>
                </div>
                <Progress value={Math.min((emp.years_since_last_promotion / 5) * 100, 100)} className="h-1.5" />
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Time with Current Manager</span>
                  <span className="font-semibold text-slate-800">{emp.years_with_curr_manager} yrs</span>
                </div>
                <Progress value={(emp.years_with_curr_manager / Math.max(emp.years_at_company, 1)) * 100} className="h-1.5" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Training Sessions (Last Year)</span>
                  <span className="font-semibold text-slate-800">{emp.training_times_last_year} of 6</span>
                </div>
                <Progress value={(emp.training_times_last_year / 6) * 100} className="h-1.5" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
