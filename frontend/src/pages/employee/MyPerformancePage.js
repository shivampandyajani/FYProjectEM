import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { employeeAPI, leaderboardAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import {
  Star, DollarSign, Clock, Briefcase, TrendingUp, Heart,
  Shield, AlertTriangle, ShieldAlert, Trophy, Zap, GraduationCap, MapPin, Users
} from 'lucide-react';
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';

const riskConfig = {
  Low: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/50', icon: Shield, msg: 'Your position looks stable.' },
  Medium: { cls: 'bg-amber-50 text-amber-700 border-amber-200/50', icon: AlertTriangle, msg: 'Some factors need attention.' },
  High: { cls: 'bg-red-50 text-red-700 border-red-200/50', icon: ShieldAlert, msg: 'Consider speaking with your manager.' },
};

const eduLabels = { 1: 'Below College', 2: 'College', 3: "Bachelor's", 4: "Master's", 5: 'Doctorate' };

export default function MyPerformancePage() {
  const { user } = useAuth();
  const [emp, setEmp] = useState(null);
  const [myRank, setMyRank] = useState(null);
  const [totalRanked, setTotalRanked] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.employee_number) return;
    Promise.all([employeeAPI.get(user.employee_number), leaderboardAPI.get()])
      .then(([empRes, lbRes]) => {
        setEmp(empRes.data);
        const leaders = lbRes.data;
        setTotalRanked(leaders.length);
        const idx = leaders.findIndex(l => l.employee_number === user.employee_number);
        setMyRank(idx >= 0 ? idx + 1 : null);
        setLoading(false);
      }).catch(() => setLoading(false));
  }, [user]);

  if (loading) return <div className="flex items-center justify-center h-[60vh]"><div className="w-7 h-7 border-[2.5px] border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;
  if (!emp) return <div className="text-center py-20 text-[#9DA1A9]">Could not load your profile</div>;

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
      <div className="mb-7">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>My Performance</h1>
        <p className="text-sm text-[#9DA1A9] mt-1">Your personal performance dashboard and career insights</p>
      </div>

      {/* Hero Card */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl mb-5 animate-fade-up overflow-hidden">
        <div className="h-[3px] bg-gradient-to-r from-teal-500 via-violet-500 to-orange-400" />
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <div className="w-14 h-14 rounded-2xl bg-[#1A1D23] flex items-center justify-center shrink-0">
              <span className="text-lg font-extrabold text-white" style={{ fontFamily: 'Outfit' }}>{emp.employee_number}</span>
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-extrabold text-[#1A1D23] mb-0.5" style={{ fontFamily: 'Outfit' }}>Employee #{emp.employee_number}</h2>
              <p className="text-[13px] text-[#5A5D65]">{emp.job_role} &middot; {emp.department} &middot; Level {emp.job_level}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <Badge className={`${rc.cls} text-[11px] font-medium gap-1 border`}><RiskIcon className="w-3 h-3" /> {rc.msg}</Badge>
                {myRank && <Badge className="bg-amber-50 text-amber-700 border-amber-200/50 text-[11px] gap-1 border"><Trophy className="w-3 h-3" /> Ranked #{myRank} of {totalRanked}</Badge>}
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] text-[#C4C9D2] uppercase tracking-wide mb-1">Your Rating</p>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4].map(i => <Star key={i} className={`w-5 h-5 ${i <= emp.performance_rating ? 'text-amber-400 fill-amber-400' : 'text-[#E5E5E0]'}`} />)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Key Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {[
          { icon: DollarSign, label: 'Monthly Income', value: `$${emp.monthly_income.toLocaleString()}`, accent: 'bg-emerald-50', accentLine: 'bg-emerald-500' },
          { icon: TrendingUp, label: 'Last Salary Hike', value: `${emp.percent_salary_hike}%`, accent: 'bg-violet-50', accentLine: 'bg-violet-500' },
          { icon: Clock, label: 'Company Tenure', value: `${emp.years_at_company} years`, accent: 'bg-blue-50', accentLine: 'bg-blue-500' },
          { icon: Briefcase, label: 'Total Experience', value: `${emp.total_working_years} years`, accent: 'bg-orange-50', accentLine: 'bg-orange-500' },
        ].map((stat, i) => (
          <Card key={stat.label} className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up overflow-hidden" style={{ animationDelay: `${(i + 1) * 40}ms` }}>
            <div className={`h-[3px] ${stat.accentLine}`} />
            <CardContent className="p-4">
              <stat.icon className="w-4 h-4 text-[#7A7D85] mb-2" strokeWidth={1.75} />
              <p className="text-[11px] text-[#9DA1A9]">{stat.label}</p>
              <p className="text-lg font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Personal Info + Radar + Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '200ms' }}>
          <CardContent className="p-5">
            <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-3">Personal Details</p>
            <div className="space-y-0">
              {[
                { icon: Users, label: 'Marital Status', val: emp.marital_status },
                { icon: GraduationCap, label: 'Education', val: `${eduLabels[emp.education]} - ${emp.education_field}` },
                { icon: MapPin, label: 'Distance to Office', val: `${emp.distance_from_home} miles` },
                { icon: Zap, label: 'Overtime', val: emp.overtime },
                { icon: Briefcase, label: 'Travel', val: emp.business_travel.replace('_', ' ') },
                { icon: Heart, label: 'Gender', val: emp.gender },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between py-2 border-b border-[#ECECEA] last:border-0">
                  <div className="flex items-center gap-2">
                    <item.icon className="w-3.5 h-3.5 text-[#C4C9D2]" strokeWidth={1.75} />
                    <span className="text-[12px] text-[#7A7D85]">{item.label}</span>
                  </div>
                  <span className="text-[12px] font-semibold text-[#1A1D23]">{item.val}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '250ms' }}>
          <CardContent className="p-5">
            <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-3">Your Satisfaction Profile</p>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#ECECEA" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: '#7A7D85' }} />
                <PolarRadiusAxis tick={{ fontSize: 8, fill: '#C4C9D2' }} domain={[0, 4]} />
                <Radar dataKey="value" stroke="#0D9373" fill="#0D9373" fillOpacity={0.12} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {compData.length > 0 && (
          <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '300ms' }}>
            <CardContent className="p-5">
              <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-3">You vs Department Average</p>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={compData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                  <XAxis dataKey="metric" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} domain={[0, 4]} />
                  <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} />
                  <Bar dataKey="you" fill="#0D9373" radius={[4, 4, 0, 0]} barSize={28} name="You" />
                  <Bar dataKey="deptAvg" fill="#C4C9D2" radius={[4, 4, 0, 0]} barSize={28} name="Dept. Average" />
                  <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Career Progress */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '350ms' }}>
        <CardContent className="p-5">
          <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Career Progress</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
            {[
              { label: 'Time in Current Role', val: emp.years_in_current_role, max: Math.max(emp.years_at_company, 1), unit: 'yrs' },
              { label: 'Since Last Promotion', val: emp.years_since_last_promotion, max: 5, unit: 'yrs' },
              { label: 'With Current Manager', val: emp.years_with_curr_manager, max: Math.max(emp.years_at_company, 1), unit: 'yrs' },
              { label: 'Training Sessions (Last Year)', val: emp.training_times_last_year, max: 6, unit: 'of 6' },
            ].map(item => (
              <div key={item.label}>
                <div className="flex justify-between text-[12px] mb-1.5">
                  <span className="text-[#7A7D85]">{item.label}</span>
                  <span className="font-semibold text-[#1A1D23]">{item.val} {item.unit}</span>
                </div>
                <div className="w-full h-1.5 bg-[#ECECEA] rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-teal-500 to-teal-400 rounded-full transition-all" style={{ width: `${Math.min((item.val / item.max) * 100, 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
