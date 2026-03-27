import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { employeeAPI } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import {
  ArrowLeft, Briefcase, MapPin, GraduationCap, Clock, DollarSign,
  Star, Shield, ShieldAlert, AlertTriangle, TrendingUp, Users, BarChart3, Zap, Heart
} from 'lucide-react';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

const riskConfig = {
  Low: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/50', icon: Shield, color: '#0D9373' },
  Medium: { cls: 'bg-amber-50 text-amber-700 border-amber-200/50', icon: AlertTriangle, color: '#D97706' },
  High: { cls: 'bg-red-50 text-red-700 border-red-200/50', icon: ShieldAlert, color: '#EF4444' },
};
const eduLabels = { 1: 'Below College', 2: 'College', 3: "Bachelor's", 4: "Master's", 5: 'Doctorate' };

function StatRow({ icon: Icon, label, value, accent }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-[#ECECEA] last:border-0">
      <div className="flex items-center gap-2.5">
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${accent || 'bg-[#F5F5F0]'}`}>
          <Icon className="w-3.5 h-3.5 text-[#5A5D65]" strokeWidth={1.75} />
        </div>
        <span className="text-[13px] text-[#7A7D85]">{label}</span>
      </div>
      <span className="text-[13px] font-semibold text-[#1A1D23]">{value}</span>
    </div>
  );
}

export default function EmployeeProfilePage() {
  const { id } = useParams();
  const { isManager } = useAuth();
  const navigate = useNavigate();
  const [emp, setEmp] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    employeeAPI.get(id).then(r => { setEmp(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="flex items-center justify-center h-[60vh]"><div className="w-7 h-7 border-[2.5px] border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;
  if (!emp) return <div className="text-center py-20 text-[#9DA1A9]">Employee not found</div>;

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
    { metric: 'Performance', you: emp.performance_rating, deptAvg: emp.peer_comparison.dept_avg_performance, roleAvg: emp.peer_comparison.role_avg_performance },
    { metric: 'Satisfaction', you: emp.job_satisfaction, deptAvg: emp.peer_comparison.dept_avg_satisfaction, roleAvg: emp.peer_comparison.role_avg_satisfaction },
  ] : [];

  return (
    <div data-testid="employee-profile-page">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4 text-[#7A7D85] hover:text-[#1A1D23] -ml-2 text-sm" data-testid="back-btn">
        <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
      </Button>

      {/* Header */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl mb-5 animate-fade-up overflow-hidden">
        <div className="h-[3px] bg-gradient-to-r from-teal-500 via-violet-500 to-orange-400" />
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <div className="w-16 h-16 rounded-2xl bg-[#1A1D23] flex items-center justify-center shrink-0">
              <span className="text-xl font-extrabold text-white" style={{ fontFamily: 'Outfit' }}>{emp.employee_number}</span>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2.5 mb-1 flex-wrap">
                <h1 className="text-lg font-extrabold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>Employee #{emp.employee_number}</h1>
                <Badge className={`${rc.cls} text-[11px] font-medium gap-1 border`}><RiskIcon className="w-3 h-3" /> {emp.risk_level} Risk</Badge>
                {emp.attrition === 'Yes' && <Badge className="bg-red-50 text-red-600 border-red-200/50 text-[11px] border">Departed</Badge>}
              </div>
              <p className="text-[13px] text-[#5A5D65] mb-2">{emp.job_role} &middot; {emp.department} &middot; Level {emp.job_level}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#9DA1A9]">
                <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" />{emp.years_at_company}y tenure</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{emp.total_working_years}y experience</span>
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{emp.distance_from_home}mi commute</span>
                <span className="flex items-center gap-1"><GraduationCap className="w-3 h-3" />{eduLabels[emp.education]} &middot; {emp.education_field}</span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] text-[#C4C9D2] uppercase tracking-wide mb-1">Performance</p>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4].map(i => <Star key={i} className={`w-5 h-5 ${i <= emp.performance_rating ? 'text-amber-400 fill-amber-400' : 'text-[#E5E5E0]'}`} />)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
        {/* Key Stats */}
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '50ms' }}>
          <CardContent className="p-5">
            <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-3">Compensation & Details</p>
            <StatRow icon={DollarSign} label="Monthly Income" value={`$${emp.monthly_income.toLocaleString()}`} />
            <StatRow icon={TrendingUp} label="Last Salary Hike" value={`${emp.percent_salary_hike}%`} />
            <StatRow icon={BarChart3} label="Stock Options" value={`Level ${emp.stock_option_level}`} />
            <StatRow icon={Users} label="Marital Status" value={emp.marital_status} />
            <StatRow icon={Briefcase} label="Travel" value={emp.business_travel.replace('_', ' ')} />
            <StatRow icon={Zap} label="Overtime" value={emp.overtime} />
            <StatRow icon={Heart} label="Gender" value={emp.gender} />
          </CardContent>
        </Card>

        {/* Satisfaction Radar */}
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '100ms' }}>
          <CardContent className="p-5">
            <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-3">Satisfaction Profile</p>
            <ResponsiveContainer width="100%" height={270}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#ECECEA" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: '#7A7D85' }} />
                <PolarRadiusAxis tick={{ fontSize: 8, fill: '#C4C9D2' }} domain={[0, 4]} />
                <Radar dataKey="value" stroke="#0D9373" fill="#0D9373" fillOpacity={0.12} strokeWidth={2} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Career Progress */}
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '150ms' }}>
          <CardContent className="p-5">
            <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-4">Career Milestones</p>
            <div className="space-y-5">
              {[
                { label: 'Time in Current Role', val: emp.years_in_current_role, max: Math.max(emp.years_at_company, 1), unit: 'yrs' },
                { label: 'Since Last Promotion', val: emp.years_since_last_promotion, max: 5, unit: 'yrs' },
                { label: 'With Current Manager', val: emp.years_with_curr_manager, max: Math.max(emp.years_at_company, 1), unit: 'yrs' },
                { label: 'Previous Companies', val: emp.num_companies_worked, max: 9, unit: '' },
                { label: 'Training (Last Year)', val: emp.training_times_last_year, max: 6, unit: 'sessions' },
              ].map(item => (
                <div key={item.label}>
                  <div className="flex items-center justify-between text-[12px] mb-1.5">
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

      {/* Peer Comparison */}
      {emp.peer_comparison && (
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '200ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Peer Comparison</p>
            <p className="text-[11px] text-[#9DA1A9] mb-4">How this employee compares to department and role averages</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-3">Metrics Comparison</p>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={compData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                    <XAxis dataKey="metric" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} domain={[0, 4]} />
                    <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} />
                    <Bar dataKey="you" fill="#0D9373" radius={[4, 4, 0, 0]} barSize={18} name="This Employee" />
                    <Bar dataKey="deptAvg" fill="#7C3AED" radius={[4, 4, 0, 0]} barSize={18} name="Dept. Avg" />
                    <Bar dataKey="roleAvg" fill="#E8864A" radius={[4, 4, 0, 0]} barSize={18} name="Role Avg" />
                    <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-3">Income Comparison</p>
                <div className="space-y-4 mt-2">
                  {[
                    { label: 'This Employee', val: emp.monthly_income, color: 'bg-teal-500' },
                    { label: 'Department Avg', val: emp.peer_comparison.dept_avg_income, color: 'bg-violet-500' },
                    { label: 'Role Average', val: emp.peer_comparison.role_avg_income, color: 'bg-orange-400' },
                  ].map(item => {
                    const maxInc = Math.max(emp.monthly_income, emp.peer_comparison.dept_avg_income, emp.peer_comparison.role_avg_income);
                    return (
                      <div key={item.label}>
                        <div className="flex justify-between text-[12px] mb-1">
                          <span className="text-[#7A7D85]">{item.label}</span>
                          <span className="font-bold text-[#1A1D23]">${Math.round(item.val).toLocaleString()}</span>
                        </div>
                        <div className="w-full h-2 bg-[#ECECEA] rounded-full overflow-hidden">
                          <div className={`h-full ${item.color} rounded-full transition-all`} style={{ width: `${(item.val / maxInc) * 100}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
