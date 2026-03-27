import { useState, useEffect } from 'react';
import { dashboardAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import { Users, TrendingDown, DollarSign, Star, Clock, Briefcase, BarChart3, Heart } from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';

const COLORS = ['#1E3A8A', '#3B82F6', '#60A5FA', '#93C5FD', '#BFDBFE'];

function KpiCard({ icon: Icon, label, value, subtitle, color = 'blue', delay = 0 }) {
  return (
    <Card className={`bg-white border border-slate-200 hover:-translate-y-[2px] hover:shadow-md transition-all duration-200 animate-fade-up`} style={{ animationDelay: `${delay}ms` }}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-[0.04em] mb-1">{label}</p>
            <p className="text-2xl font-bold text-slate-900 tracking-tight" style={{ fontFamily: 'Manrope' }}>{value}</p>
            {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
          </div>
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
            color === 'blue' ? 'bg-blue-50 text-blue-900' :
            color === 'green' ? 'bg-emerald-50 text-emerald-700' :
            color === 'red' ? 'bg-red-50 text-red-600' :
            color === 'amber' ? 'bg-amber-50 text-amber-600' : 'bg-slate-50 text-slate-600'
          }`}>
            <Icon className="w-4.5 h-4.5" strokeWidth={1.5} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function OverviewPage() {
  const [kpis, setKpis] = useState(null);
  const [timeSeries, setTimeSeries] = useState(null);
  const [demographics, setDemographics] = useState(null);

  useEffect(() => {
    dashboardAPI.overview().then(r => setKpis(r.data));
    dashboardAPI.timeSeries().then(r => setTimeSeries(r.data));
    dashboardAPI.demographics().then(r => setDemographics(r.data));
  }, []);

  if (!kpis) return <div className="flex items-center justify-center h-96"><div className="w-8 h-8 border-2 border-blue-900 border-t-transparent rounded-full animate-spin" /></div>;

  const deptData = demographics ? Object.entries(demographics.by_department).map(([name, value]) => ({ name, value })) : [];
  const attritionDeptData = demographics ? Object.entries(demographics.attrition_by_department).map(([name, rate]) => ({ name, rate: (rate * 100) })) : [];

  return (
    <div data-testid="overview-page">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900" style={{ fontFamily: 'Manrope' }}>Executive Overview</h1>
        <p className="text-sm text-slate-500 mt-1">Key workforce metrics and trends at a glance</p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard icon={Users} label="Total Employees" value={kpis.total_employees.toLocaleString()} subtitle={`${kpis.departments} departments`} delay={50} />
        <KpiCard icon={TrendingDown} label="Attrition Rate" value={`${(kpis.attrition_rate * 100).toFixed(1)}%`} subtitle={`${kpis.attrition_count} departures`} color="red" delay={100} />
        <KpiCard icon={DollarSign} label="Avg. Income" value={`$${kpis.avg_monthly_income.toLocaleString()}`} subtitle="Monthly average" color="green" delay={150} />
        <KpiCard icon={Star} label="Avg. Performance" value={kpis.avg_performance_rating.toFixed(2)} subtitle="Out of 4.0" color="amber" delay={200} />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard icon={Heart} label="Job Satisfaction" value={kpis.avg_job_satisfaction.toFixed(2)} subtitle="Out of 4.0" color="green" delay={250} />
        <KpiCard icon={Clock} label="Avg. Tenure" value={`${kpis.avg_years_at_company} yrs`} subtitle="At company" delay={300} />
        <KpiCard icon={BarChart3} label="Work-Life Balance" value={kpis.avg_work_life_balance.toFixed(2)} subtitle="Out of 4.0" color="blue" delay={350} />
        <KpiCard icon={Briefcase} label="Overtime Rate" value={`${(kpis.overtime_rate * 100).toFixed(1)}%`} subtitle="Working overtime" color="amber" delay={400} />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Performance Trend */}
        <Card className="lg:col-span-2 bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '200ms' }}>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-4" style={{ fontFamily: 'Manrope' }}>Performance by Company Tenure</h3>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={timeSeries?.tenure_performance?.filter(d => d.employee_count > 5) || []}>
                <defs>
                  <linearGradient id="perfGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1E3A8A" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#1E3A8A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="years" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} label={{ value: 'Years at Company', position: 'insideBottom', offset: -5, fontSize: 11, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} domain={[2, 4]} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} />
                <Area type="monotone" dataKey="avg_performance" stroke="#1E3A8A" fill="url(#perfGrad)" strokeWidth={2} name="Avg. Performance" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Department Distribution */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '250ms' }}>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-4" style={{ fontFamily: 'Manrope' }}>Workforce by Department</h3>
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={deptData} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" paddingAngle={2}>
                  {deptData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-3 mt-2 justify-center">
              {deptData.map((d, i) => (
                <div key={d.name} className="flex items-center gap-1.5 text-xs text-slate-600">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  {d.name}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Attrition by Department */}
      <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '300ms' }}>
        <CardContent className="p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-4" style={{ fontFamily: 'Manrope' }}>Attrition Rate by Department</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={attritionDeptData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} width={140} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} formatter={(v) => `${v.toFixed(1)}%`} />
              <Bar dataKey="rate" fill="#1E3A8A" radius={[0, 4, 4, 0]} barSize={20} name="Attrition Rate" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
