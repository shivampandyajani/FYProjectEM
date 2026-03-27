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
  Star, Heart, Shield, ShieldAlert, AlertTriangle, TrendingUp, Users, BarChart3
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

const riskConfig = {
  Low: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Shield },
  Medium: { cls: 'bg-amber-50 text-amber-700 border-amber-200', icon: AlertTriangle },
  High: { cls: 'bg-red-50 text-red-700 border-red-200', icon: ShieldAlert },
};

const educationLabels = { 1: 'Below College', 2: 'College', 3: 'Bachelor', 4: 'Master', 5: 'Doctor' };
const satisfactionLabels = { 1: 'Low', 2: 'Medium', 3: 'High', 4: 'Very High' };

function StatItem({ icon: Icon, label, value, color = 'slate' }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
        color === 'blue' ? 'bg-blue-50 text-blue-900' :
        color === 'green' ? 'bg-emerald-50 text-emerald-700' :
        color === 'amber' ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-600'
      }`}>
        <Icon className="w-4 h-4" strokeWidth={1.5} />
      </div>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-sm font-semibold text-slate-800">{value}</p>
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

  useEffect(() => {
    employeeAPI.get(id).then(r => { setEmp(r.data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="flex items-center justify-center h-96"><div className="w-8 h-8 border-2 border-blue-900 border-t-transparent rounded-full animate-spin" /></div>;
  if (!emp) return <div className="text-center py-20 text-slate-500">Employee not found</div>;

  const rc = riskConfig[emp.risk_level] || riskConfig.Low;
  const RiskIcon = rc.icon;

  const radarData = [
    { metric: 'Job Satisfaction', value: emp.job_satisfaction, max: 4 },
    { metric: 'Environment', value: emp.environment_satisfaction, max: 4 },
    { metric: 'Work-Life', value: emp.work_life_balance, max: 4 },
    { metric: 'Job Involvement', value: emp.job_involvement, max: 4 },
    { metric: 'Relationship', value: emp.relationship_satisfaction, max: 4 },
  ];

  const peerData = emp.peer_comparison ? [
    { metric: 'Income', you: emp.monthly_income, dept: emp.peer_comparison.dept_avg_income, role: emp.peer_comparison.role_avg_income },
  ] : [];

  const comparisonBars = emp.peer_comparison ? [
    { label: 'Performance', you: emp.performance_rating, dept: emp.peer_comparison.dept_avg_performance, role: emp.peer_comparison.role_avg_performance, max: 4 },
    { label: 'Satisfaction', you: emp.job_satisfaction, dept: emp.peer_comparison.dept_avg_satisfaction, role: emp.peer_comparison.role_avg_satisfaction, max: 4 },
  ] : [];

  return (
    <div data-testid="employee-profile-page">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4 text-slate-600 hover:text-slate-900 -ml-2" data-testid="back-btn">
        <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
      </Button>

      {/* Header */}
      <Card className="bg-white border border-slate-200 mb-6 animate-fade-up">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <div className="w-16 h-16 rounded-xl bg-blue-900 flex items-center justify-center shrink-0">
              <span className="text-xl font-bold text-white" style={{ fontFamily: 'Manrope' }}>{emp.employee_number}</span>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-1 flex-wrap">
                <h1 className="text-xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>Employee #{emp.employee_number}</h1>
                <Badge className={`${rc.cls} text-xs font-medium gap-1`}>
                  <RiskIcon className="w-3 h-3" /> {emp.risk_level} Risk
                </Badge>
                {emp.attrition === 'Yes' && <Badge className="bg-red-50 text-red-700 border-red-200 text-xs">Left Company</Badge>}
              </div>
              <p className="text-sm text-slate-600 mb-2">{emp.job_role} &middot; {emp.department} &middot; Level {emp.job_level}</p>
              <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" />{emp.years_at_company} yrs at company</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{emp.total_working_years} yrs experience</span>
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{emp.distance_from_home} mi from office</span>
                <span className="flex items-center gap-1"><GraduationCap className="w-3 h-3" />{educationLabels[emp.education]} - {emp.education_field}</span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-slate-500 mb-1">Performance Rating</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4].map(i => (
                  <Star key={i} className={`w-5 h-5 ${i <= emp.performance_rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`} />
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Key Stats */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '50ms' }}>
          <CardContent className="p-5">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4">Personal Details</h3>
            <div className="space-y-4">
              <StatItem icon={DollarSign} label="Monthly Income" value={`$${emp.monthly_income.toLocaleString()}`} color="green" />
              <StatItem icon={TrendingUp} label="Salary Hike" value={`${emp.percent_salary_hike}%`} color="blue" />
              <StatItem icon={Users} label="Marital Status" value={emp.marital_status} />
              <StatItem icon={BarChart3} label="Stock Options" value={`Level ${emp.stock_option_level}`} color="amber" />
              <StatItem icon={Briefcase} label="Business Travel" value={emp.business_travel.replace('_', ' ')} />
              <StatItem icon={Clock} label="Overtime" value={emp.overtime} color={emp.overtime === 'Yes' ? 'amber' : 'green'} />
            </div>
          </CardContent>
        </Card>

        {/* Satisfaction Radar */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '100ms' }}>
          <CardContent className="p-5">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4">Satisfaction Profile</h3>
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

        {/* Career Timeline */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '150ms' }}>
          <CardContent className="p-5">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4">Career Milestones</h3>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Time in Current Role</span>
                  <span className="font-semibold text-slate-800">{emp.years_in_current_role} yrs</span>
                </div>
                <Progress value={(emp.years_in_current_role / Math.max(emp.years_at_company, 1)) * 100} className="h-1.5" />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Time Since Promotion</span>
                  <span className="font-semibold text-slate-800">{emp.years_since_last_promotion} yrs</span>
                </div>
                <Progress value={Math.min((emp.years_since_last_promotion / 5) * 100, 100)} className="h-1.5" />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Time with Manager</span>
                  <span className="font-semibold text-slate-800">{emp.years_with_curr_manager} yrs</span>
                </div>
                <Progress value={(emp.years_with_curr_manager / Math.max(emp.years_at_company, 1)) * 100} className="h-1.5" />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Previous Companies</span>
                  <span className="font-semibold text-slate-800">{emp.num_companies_worked}</span>
                </div>
                <Progress value={(emp.num_companies_worked / 9) * 100} className="h-1.5" />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-600">Training (Last Year)</span>
                  <span className="font-semibold text-slate-800">{emp.training_times_last_year} sessions</span>
                </div>
                <Progress value={(emp.training_times_last_year / 6) * 100} className="h-1.5" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Peer Comparison */}
      {emp.peer_comparison && (
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '200ms' }}>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>How They Compare</h3>
            <p className="text-xs text-slate-500 mb-4">Comparison against department and role averages</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Income comparison */}
              <div className="text-center">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Monthly Income</p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">This Employee</span>
                    <span className="font-bold text-blue-900">${emp.monthly_income.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Dept. Average</span>
                    <span className="font-medium text-slate-700">${emp.peer_comparison.dept_avg_income.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Role Average</span>
                    <span className="font-medium text-slate-700">${emp.peer_comparison.role_avg_income.toLocaleString()}</span>
                  </div>
                </div>
              </div>
              {comparisonBars.map(item => (
                <div key={item.label} className="text-center">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">{item.label}</p>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">This Employee</span>
                      <span className="font-bold text-blue-900">{item.you}/{item.max}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Dept. Average</span>
                      <span className="font-medium text-slate-700">{item.dept.toFixed(2)}/{item.max}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600">Role Average</span>
                      <span className="font-medium text-slate-700">{item.role.toFixed(2)}/{item.max}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
