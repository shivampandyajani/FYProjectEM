import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { employeeAPI } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  ArrowLeft, Briefcase, MapPin, GraduationCap, Clock, DollarSign,
  Star, Shield, ShieldAlert, AlertTriangle, TrendingUp, Users, BarChart3,
  Zap, Heart, Award, Target, Activity, Lightbulb, CheckCircle2,
  AlertCircle, ArrowUpRight, ArrowDownRight, Minus, PieChart, Gauge
} from 'lucide-react';
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart as RechartsPie, Pie, Cell
} from 'recharts';

const C = { teal: '#0D9373', violet: '#7C3AED', orange: '#E8864A', blue: '#3B82F6', red: '#EF4444', green: '#22C55E', amber: '#F59E0B' };

const riskConfig = {
  Low: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/50', icon: Shield, color: '#0D9373', label: 'Low Risk' },
  Medium: { cls: 'bg-amber-50 text-amber-700 border-amber-200/50', icon: AlertTriangle, color: '#D97706', label: 'Medium Risk' },
  High: { cls: 'bg-red-50 text-red-700 border-red-200/50', icon: ShieldAlert, color: '#EF4444', label: 'High Risk' },
};
const eduLabels = { 1: 'Below College', 2: 'College', 3: "Bachelor's", 4: "Master's", 5: 'Doctorate' };
const tipStyle = { fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' };

function StatRow({ icon: Icon, label, value, accent, sub }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-[#ECECEA] last:border-0">
      <div className="flex items-center gap-2.5">
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${accent || 'bg-[#F5F5F0]'}`}>
          <Icon className="w-3.5 h-3.5 text-[#5A5D65]" strokeWidth={1.75} />
        </div>
        <div>
          <span className="text-[13px] text-[#7A7D85]">{label}</span>
          {sub && <p className="text-[10px] text-[#C4C9D2]">{sub}</p>}
        </div>
      </div>
      <span className="text-[13px] font-semibold text-[#1A1D23]">{value}</span>
    </div>
  );
}

function PercentileBar({ label, value, percentile, color = 'teal' }) {
  const bgMap = { teal: 'bg-teal-500', violet: 'bg-violet-500', orange: 'bg-orange-400', blue: 'bg-blue-500' };
  return (
    <div className="mb-3">
      <div className="flex justify-between text-[12px] mb-1">
        <span className="text-[#7A7D85]">{label}</span>
        <span className="font-semibold text-[#1A1D23]">{value}</span>
      </div>
      <div className="relative w-full h-2 bg-[#ECECEA] rounded-full">
        <div className={`h-full ${bgMap[color]} rounded-full transition-all`} style={{ width: `${percentile}%` }} />
        <div className="absolute top-3 text-[9px] text-[#9DA1A9]" style={{ left: `${Math.min(percentile, 90)}%` }}>
          {percentile?.toFixed(0)}th percentile
        </div>
      </div>
    </div>
  );
}

export default function EmployeeProfilePage() {
  const { id } = useParams();
  const { isManager } = useAuth();
  const navigate = useNavigate();
  const [emp, setEmp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    employeeAPI.get(id).then(r => { setEmp(r.data); setLoading(false); }).catch(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="flex items-center justify-center h-[60vh]"><div className="w-7 h-7 border-[2.5px] border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;
  if (!emp) return <div className="text-center py-20 text-[#9DA1A9]">Employee not found</div>;

  const rc = riskConfig[emp.risk_level] || riskConfig.Low;
  const RiskIcon = rc.icon;
  const engagement = emp.engagement_metrics || {};
  const career = emp.career_trajectory || {};
  const compAnalysis = emp.compensation_analysis || {};
  const recs = emp.retention_recommendations || [];
  const riskFactors = emp.risk_factors || [];

  const radarData = [
    { metric: 'Job Satisfaction', value: emp.job_satisfaction, fullMark: 4 },
    { metric: 'Environment', value: emp.environment_satisfaction, fullMark: 4 },
    { metric: 'Work-Life', value: emp.work_life_balance, fullMark: 4 },
    { metric: 'Involvement', value: emp.job_involvement, fullMark: 4 },
    { metric: 'Relationships', value: emp.relationship_satisfaction, fullMark: 4 },
  ];

  const compData = emp.peer_comparison ? [
    { metric: 'Performance', you: emp.performance_rating, deptAvg: emp.peer_comparison.dept_avg_performance, roleAvg: emp.peer_comparison.role_avg_performance },
    { metric: 'Satisfaction', you: emp.job_satisfaction, deptAvg: emp.peer_comparison.dept_avg_satisfaction, roleAvg: emp.peer_comparison.role_avg_satisfaction },
    { metric: 'Work-Life', you: emp.work_life_balance, deptAvg: emp.peer_comparison.dept_avg_wlb || 0, roleAvg: 0 },
  ] : [];

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: 'performance', label: 'Performance & Engagement' },
    { key: 'compensation', label: 'Compensation' },
    { key: 'risk', label: 'Risk Analysis' },
    { key: 'recommendations', label: 'Action Plan' },
  ];

  const priorityColors = { High: 'bg-red-50 text-red-700 border-red-200', Medium: 'bg-amber-50 text-amber-700 border-amber-200', Low: 'bg-blue-50 text-blue-700 border-blue-200' };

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
                {career.career_stage && <Badge className="bg-violet-50 text-violet-700 border-violet-200/50 text-[11px] border">{career.career_stage} Career</Badge>}
              </div>
              <p className="text-[13px] text-[#5A5D65] mb-2">{emp.job_role} &middot; {emp.department} &middot; Level {emp.job_level}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#9DA1A9]">
                <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" />{emp.years_at_company}y tenure</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{emp.total_working_years}y experience</span>
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{emp.distance_from_home}mi commute</span>
                <span className="flex items-center gap-1"><GraduationCap className="w-3 h-3" />{eduLabels[emp.education]} &middot; {emp.education_field}</span>
                <span className="flex items-center gap-1"><Users className="w-3 h-3" />{emp.gender} &middot; {emp.marital_status} &middot; Age {emp.age}</span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] text-[#C4C9D2] uppercase tracking-wide mb-1">Performance</p>
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4].map(i => <Star key={i} className={`w-5 h-5 ${i <= emp.performance_rating ? 'text-amber-400 fill-amber-400' : 'text-[#E5E5E0]'}`} />)}
              </div>
              {emp.risk_score != null && (
                <p className="text-[11px] text-[#9DA1A9] mt-2">Risk Score: <strong className="text-[#1A1D23]">{(emp.risk_score * 100).toFixed(0)}%</strong></p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tab Navigation */}
      <div className="flex gap-1 mb-5 bg-white/40 border border-[#E5E5E0]/50 p-1 rounded-xl overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-2 rounded-lg text-[12px] font-medium transition-all whitespace-nowrap ${
              activeTab === tab.key ? 'bg-teal-50 text-teal-700 shadow-sm' : 'text-[#7A7D85] hover:bg-[#F5F5F0]'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ========== OVERVIEW TAB ========== */}
      {activeTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-5">
            {/* Key Stats */}
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
              <CardContent className="p-5">
                <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-3">Personal & Employment</p>
                <StatRow icon={DollarSign} label="Monthly Income" value={`$${emp.monthly_income.toLocaleString()}`} />
                <StatRow icon={TrendingUp} label="Last Salary Hike" value={`${emp.percent_salary_hike}%`} sub={compAnalysis.salary_hike_vs_avg ? `${compAnalysis.salary_hike_vs_avg > 0 ? '+' : ''}${compAnalysis.salary_hike_vs_avg}% vs dept avg` : ''} />
                <StatRow icon={BarChart3} label="Stock Options" value={`Level ${emp.stock_option_level}`} />
                <StatRow icon={Briefcase} label="Travel" value={emp.business_travel?.replace(/_/g, ' ')} />
                <StatRow icon={Zap} label="Overtime" value={emp.overtime} />
                <StatRow icon={Award} label="Training (Last Year)" value={`${emp.training_times_last_year} sessions`} />
              </CardContent>
            </Card>

            {/* Satisfaction Radar */}
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
              <CardContent className="p-5">
                <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-1">Satisfaction Profile</p>
                <p className="text-[10px] text-[#C4C9D2] mb-2">Overall Index: <strong className="text-[#5A5D65]">{engagement.satisfaction_index?.toFixed(1)}/4.0</strong></p>
                <ResponsiveContainer width="100%" height={250}>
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
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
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

          {/* Quick Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            <div className="p-3 bg-white/80 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
              <div className="flex items-center gap-2 mb-1">
                <Activity className="w-4 h-4 text-teal-600" />
                <span className="text-[10px] text-[#9DA1A9]">Engagement</span>
              </div>
              <p className="text-lg font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{engagement.engagement_score?.toFixed(1)}</p>
              <p className="text-[10px] text-[#C4C9D2]">Dept avg: {engagement.dept_avg_engagement?.toFixed(1)}</p>
            </div>
            <div className="p-3 bg-white/80 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-violet-600" />
                <span className="text-[10px] text-[#9DA1A9]">Growth Rate</span>
              </div>
              <p className="text-lg font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{career.growth_rate?.toFixed(2)}</p>
              <p className="text-[10px] text-[#C4C9D2]">levels/year</p>
            </div>
            <div className="p-3 bg-white/80 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
              <div className="flex items-center gap-2 mb-1">
                <Target className="w-4 h-4 text-orange-500" />
                <span className="text-[10px] text-[#9DA1A9]">Yrs/Company</span>
              </div>
              <p className="text-lg font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{career.years_per_company?.toFixed(1)}</p>
              <p className="text-[10px] text-[#C4C9D2]">{career.companies_worked} companies</p>
            </div>
            <div className="p-3 bg-white/80 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
              <div className="flex items-center gap-2 mb-1">
                <DollarSign className="w-4 h-4 text-blue-500" />
                <span className="text-[10px] text-[#9DA1A9]">Annual Income</span>
              </div>
              <p className="text-lg font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>${compAnalysis.annual_income?.toLocaleString()}</p>
              <p className="text-[10px] text-[#C4C9D2]">Pay equity: {compAnalysis.pay_equity_ratio?.toFixed(2)}x</p>
            </div>
          </div>
        </>
      )}

      {/* ========== PERFORMANCE & ENGAGEMENT TAB ========== */}
      {activeTab === 'performance' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
            {/* Peer Comparison Chart */}
            {emp.peer_comparison && compData.length > 0 && (
              <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
                <CardContent className="p-5">
                  <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-3">Peer Comparison</p>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={compData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                      <XAxis dataKey="metric" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} domain={[0, 4]} />
                      <Tooltip contentStyle={tipStyle} />
                      <Bar dataKey="you" fill="#0D9373" radius={[4, 4, 0, 0]} barSize={18} name="This Employee" />
                      <Bar dataKey="deptAvg" fill="#7C3AED" radius={[4, 4, 0, 0]} barSize={18} name="Dept. Avg" />
                      <Bar dataKey="roleAvg" fill="#E8864A" radius={[4, 4, 0, 0]} barSize={18} name="Role Avg" />
                      <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Engagement Breakdown */}
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
              <CardContent className="p-5">
                <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-3">Engagement Breakdown</p>
                <div className="space-y-4">
                  {[
                    { label: 'Job Involvement', value: emp.job_involvement, level: engagement.involvement_level, color: 'teal' },
                    { label: 'Job Satisfaction', value: emp.job_satisfaction, level: engagement.satisfaction_level, color: 'violet' },
                    { label: 'Environment Satisfaction', value: emp.environment_satisfaction, level: emp.environment_satisfaction >= 3 ? 'High' : emp.environment_satisfaction >= 2 ? 'Medium' : 'Low', color: 'orange' },
                    { label: 'Work-Life Balance', value: emp.work_life_balance, level: emp.work_life_balance >= 3 ? 'Good' : emp.work_life_balance >= 2 ? 'Fair' : 'Poor', color: 'blue' },
                    { label: 'Relationship Satisfaction', value: emp.relationship_satisfaction, level: emp.relationship_satisfaction >= 3 ? 'Strong' : emp.relationship_satisfaction >= 2 ? 'Average' : 'Weak', color: 'teal' },
                  ].map(item => {
                    const colorMap = { teal: 'bg-teal-500', violet: 'bg-violet-500', orange: 'bg-orange-400', blue: 'bg-blue-500' };
                    const levelColors = { High: 'text-green-600', Medium: 'text-amber-600', Low: 'text-red-600', Good: 'text-green-600', Fair: 'text-amber-600', Poor: 'text-red-600', Strong: 'text-green-600', Average: 'text-amber-600', Weak: 'text-red-600' };
                    return (
                      <div key={item.label}>
                        <div className="flex items-center justify-between text-[12px] mb-1.5">
                          <span className="text-[#7A7D85]">{item.label}</span>
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-medium ${levelColors[item.level] || ''}`}>{item.level}</span>
                            <span className="font-semibold text-[#1A1D23]">{item.value}/4</span>
                          </div>
                        </div>
                        <div className="w-full h-2 bg-[#ECECEA] rounded-full overflow-hidden">
                          <div className={`h-full ${colorMap[item.color]} rounded-full transition-all`} style={{ width: `${(item.value / 4) * 100}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 p-3 bg-[#F5F5F0]/50 rounded-lg">
                  <p className="text-[11px] text-[#7A7D85]">Overall Engagement Score: <strong className="text-[#1A1D23] text-[14px]">{engagement.engagement_score?.toFixed(1)}</strong></p>
                  <p className="text-[10px] text-[#C4C9D2] mt-0.5">Department Average: {engagement.dept_avg_engagement?.toFixed(1)}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Career Trajectory */}
          <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up mb-5">
            <CardContent className="p-5">
              <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Career Trajectory</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 bg-[#F5F5F0]/50 rounded-xl text-center">
                  <p className="text-[10px] text-[#9DA1A9]">Career Stage</p>
                  <p className="text-[14px] font-bold text-[#1A1D23] mt-1">{career.career_stage}</p>
                  <p className="text-[10px] text-[#C4C9D2]">{career.total_experience}y total exp.</p>
                </div>
                <div className="p-3 bg-[#F5F5F0]/50 rounded-xl text-center">
                  <p className="text-[10px] text-[#9DA1A9]">Growth Rate</p>
                  <p className="text-[14px] font-bold text-[#1A1D23] mt-1">{career.growth_rate?.toFixed(2)}</p>
                  <p className="text-[10px] text-[#C4C9D2]">levels per year</p>
                </div>
                <div className="p-3 bg-[#F5F5F0]/50 rounded-xl text-center">
                  <p className="text-[10px] text-[#9DA1A9]">Promotion Wait</p>
                  <p className="text-[14px] font-bold text-[#1A1D23] mt-1">{emp.years_since_last_promotion}y</p>
                  <p className="text-[10px] text-[#C4C9D2]">{career.dept_peers_promoted_faster?.toFixed(0)}% promoted faster</p>
                </div>
                <div className="p-3 bg-[#F5F5F0]/50 rounded-xl text-center">
                  <p className="text-[10px] text-[#9DA1A9]">Avg per Company</p>
                  <p className="text-[14px] font-bold text-[#1A1D23] mt-1">{career.years_per_company?.toFixed(1)}y</p>
                  <p className="text-[10px] text-[#C4C9D2]">{career.companies_worked} companies</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* ========== COMPENSATION TAB ========== */}
      {activeTab === 'compensation' && emp.peer_comparison && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
            {/* Income Percentile */}
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
              <CardContent className="p-5">
                <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-4">Income Percentile Rankings</p>
                <div className="space-y-6">
                  <PercentileBar label="vs Department" value={`$${emp.monthly_income.toLocaleString()}`} percentile={emp.peer_comparison.income_percentile} color="teal" />
                  <PercentileBar label="vs Role" value={`$${emp.monthly_income.toLocaleString()}`} percentile={emp.peer_comparison.role_income_percentile} color="violet" />
                  <PercentileBar label="vs Job Level" value={`$${emp.monthly_income.toLocaleString()}`} percentile={emp.peer_comparison.level_income_percentile} color="orange" />
                </div>
              </CardContent>
            </Card>

            {/* Income Comparison */}
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
              <CardContent className="p-5">
                <p className="text-[10px] font-semibold text-[#9DA1A9] uppercase tracking-wider mb-3">Income Comparison</p>
                <div className="space-y-4 mt-2">
                  {[
                    { label: 'This Employee', val: emp.monthly_income, color: 'bg-teal-500' },
                    { label: 'Department Avg', val: emp.peer_comparison.dept_avg_income, color: 'bg-violet-500' },
                    { label: 'Dept Median', val: emp.peer_comparison.dept_median_income, color: 'bg-violet-300' },
                    { label: 'Role Average', val: emp.peer_comparison.role_avg_income, color: 'bg-orange-400' },
                    { label: 'Level Average', val: emp.peer_comparison.level_avg_income, color: 'bg-blue-400' },
                  ].map(item => {
                    const maxInc = Math.max(emp.monthly_income, emp.peer_comparison.dept_avg_income, emp.peer_comparison.role_avg_income, emp.peer_comparison.level_avg_income || 0);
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
              </CardContent>
            </Card>
          </div>

          {/* Compensation Details */}
          <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up mb-5">
            <CardContent className="p-5">
              <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Compensation Breakdown</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 bg-[#F5F5F0]/50 rounded-xl text-center">
                  <p className="text-[10px] text-[#9DA1A9]">Annual Income</p>
                  <p className="text-[16px] font-bold text-[#1A1D23] mt-1">${compAnalysis.annual_income?.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-[#F5F5F0]/50 rounded-xl text-center">
                  <p className="text-[10px] text-[#9DA1A9]">Pay Equity Ratio</p>
                  <p className={`text-[16px] font-bold mt-1 ${compAnalysis.pay_equity_ratio >= 1 ? 'text-green-600' : 'text-red-600'}`}>{compAnalysis.pay_equity_ratio?.toFixed(2)}x</p>
                  <p className="text-[9px] text-[#C4C9D2]">vs role average</p>
                </div>
                <div className="p-3 bg-[#F5F5F0]/50 rounded-xl text-center">
                  <p className="text-[10px] text-[#9DA1A9]">Salary Hike</p>
                  <p className="text-[16px] font-bold text-[#1A1D23] mt-1">{emp.percent_salary_hike}%</p>
                  <p className="text-[9px] text-[#C4C9D2]">{compAnalysis.salary_hike_vs_avg > 0 ? '+' : ''}{compAnalysis.salary_hike_vs_avg?.toFixed(1)}% vs avg</p>
                </div>
                <div className="p-3 bg-[#F5F5F0]/50 rounded-xl text-center">
                  <p className="text-[10px] text-[#9DA1A9]">Stock Options</p>
                  <p className="text-[16px] font-bold text-[#1A1D23] mt-1">Level {emp.stock_option_level}</p>
                  <p className="text-[9px] text-[#C4C9D2]">{compAnalysis.has_stock_options ? 'Has options' : 'No options'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* ========== RISK ANALYSIS TAB ========== */}
      {activeTab === 'risk' && (
        <>
          {/* Risk Score Card */}
          <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl mb-5 animate-fade-up overflow-hidden">
            <div className="h-[3px]" style={{ background: `linear-gradient(to right, ${rc.color}, ${rc.color}50)` }} />
            <CardContent className="p-5">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl flex items-center justify-center" style={{ background: `${rc.color}10` }}>
                  <div className="text-center">
                    <p className="text-[22px] font-extrabold" style={{ color: rc.color, fontFamily: 'Outfit' }}>{emp.risk_score != null ? (emp.risk_score * 100).toFixed(0) : 'N/A'}%</p>
                    <p className="text-[9px]" style={{ color: rc.color }}>Risk Score</p>
                  </div>
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{rc.label}</h3>
                  <p className="text-[12px] text-[#7A7D85] mt-0.5">
                    {emp.risk_level === 'High' ? 'This employee shows significant attrition risk factors. Immediate intervention recommended.' :
                     emp.risk_level === 'Medium' ? 'Some risk factors present. Monitor closely and consider proactive engagement.' :
                     'Employee appears stable with low attrition risk. Continue regular check-ins.'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Risk Factors */}
          {riskFactors.length > 0 && (
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl mb-5 animate-fade-up">
              <CardContent className="p-5">
                <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Risk Factor Breakdown</p>
                <p className="text-[11px] text-[#9DA1A9] mb-4">Top factors contributing to this employee's attrition risk score</p>
                <div className="space-y-3">
                  {riskFactors.map((factor, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-lg bg-red-50 flex items-center justify-center text-[10px] font-bold text-red-600 shrink-0">{i + 1}</div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-[12px] mb-1">
                          <span className="text-[#5A5D65] font-medium">{factor.factor}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-[#9DA1A9]">Value: {factor.raw_value}</span>
                            <span className={`text-[10px] font-medium ${factor.direction === 'increases' ? 'text-red-500' : 'text-green-500'}`}>
                              {factor.direction === 'increases' ? <ArrowUpRight className="w-3 h-3 inline" /> : <ArrowDownRight className="w-3 h-3 inline" />}
                              {(factor.contribution * 100).toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-1.5 bg-[#ECECEA] rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-red-400 to-red-500 rounded-full" style={{ width: `${Math.min(factor.contribution * 100 * 5, 100)}%` }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Attrition Context */}
          {emp.peer_comparison && (
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up mb-5">
              <CardContent className="p-5">
                <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Attrition Context</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-3 bg-[#F5F5F0]/50 rounded-xl text-center">
                    <p className="text-[10px] text-[#9DA1A9]">Dept Attrition Rate</p>
                    <p className="text-[16px] font-bold text-[#1A1D23] mt-1">{(emp.peer_comparison.dept_attrition_rate * 100).toFixed(1)}%</p>
                    <p className="text-[9px] text-[#C4C9D2]">{emp.peer_comparison.dept_count} employees</p>
                  </div>
                  <div className="p-3 bg-[#F5F5F0]/50 rounded-xl text-center">
                    <p className="text-[10px] text-[#9DA1A9]">Role Attrition Rate</p>
                    <p className="text-[16px] font-bold text-[#1A1D23] mt-1">{(emp.peer_comparison.role_attrition_rate * 100).toFixed(1)}%</p>
                    <p className="text-[9px] text-[#C4C9D2]">{emp.peer_comparison.role_count} in role</p>
                  </div>
                  <div className="p-3 bg-[#F5F5F0]/50 rounded-xl text-center">
                    <p className="text-[10px] text-[#9DA1A9]">Dept Avg Tenure</p>
                    <p className="text-[16px] font-bold text-[#1A1D23] mt-1">{emp.peer_comparison.dept_avg_tenure}y</p>
                    <p className="text-[9px] text-[#C4C9D2]">This emp: {emp.years_at_company}y</p>
                  </div>
                  <div className="p-3 bg-[#F5F5F0]/50 rounded-xl text-center">
                    <p className="text-[10px] text-[#9DA1A9]">Dept Avg Age</p>
                    <p className="text-[16px] font-bold text-[#1A1D23] mt-1">{emp.peer_comparison.dept_avg_age}</p>
                    <p className="text-[9px] text-[#C4C9D2]">This emp: {emp.age}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* ========== ACTION PLAN TAB ========== */}
      {activeTab === 'recommendations' && (
        <>
          {recs.length > 0 && (
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl mb-5 animate-fade-up">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide">Retention Recommendations</p>
                </div>
                <div className="space-y-3">
                  {recs.map((rec, i) => (
                    <div key={i} className={`p-4 rounded-xl border ${priorityColors[rec.priority] || 'bg-[#F5F5F0] border-[#ECECEA]'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge className={`text-[10px] ${priorityColors[rec.priority]}`}>{rec.priority}</Badge>
                          <span className="text-[12px] font-semibold text-[#1A1D23]">{rec.category}</span>
                        </div>
                      </div>
                      <p className="text-[12px] text-[#5A5D65] leading-relaxed">{rec.recommendation}</p>
                      <p className="text-[10px] text-[#9DA1A9] mt-2 italic flex items-center gap-1">
                        <Info className="w-3 h-3" /> {rec.impact}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quick Action Items */}
          <Card className="bg-gradient-to-r from-teal-50 to-violet-50 border border-teal-100 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
            <CardContent className="p-5">
              <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-3">Summary Action Items</p>
              <div className="space-y-2">
                {recs.filter(r => r.priority === 'High').length > 0 && (
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <p className="text-[12px] text-[#5A5D65]"><strong>{recs.filter(r => r.priority === 'High').length}</strong> high-priority actions need immediate attention</p>
                  </div>
                )}
                {recs.filter(r => r.priority === 'Medium').length > 0 && (
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-[12px] text-[#5A5D65]"><strong>{recs.filter(r => r.priority === 'Medium').length}</strong> medium-priority areas to address in the next cycle</p>
                  </div>
                )}
                {recs.filter(r => r.priority === 'Low').length > 0 && (
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                    <p className="text-[12px] text-[#5A5D65]"><strong>{recs.filter(r => r.priority === 'Low').length}</strong> areas for ongoing monitoring and improvement</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
