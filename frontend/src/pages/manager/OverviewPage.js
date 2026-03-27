import { useState, useEffect } from 'react';
import { dashboardAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import {
  Users, TrendingDown, DollarSign, Star, Clock, Briefcase, BarChart3, Heart,
  ArrowUpRight, ArrowDownRight, Zap, GraduationCap
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';

const PALETTE = ['#0D9373', '#7C3AED', '#E8864A', '#EC4899', '#3B82F6', '#EAB308'];

function KpiCard({ icon: Icon, label, value, subtitle, accent, delay = 0 }) {
  return (
    <Card className="group bg-white/80 backdrop-blur border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 animate-fade-up rounded-xl overflow-hidden" style={{ animationDelay: `${delay}ms` }}>
      <CardContent className="p-5 relative">
        <div className={`absolute top-0 left-0 w-full h-[3px] ${accent}`} />
        <div className="flex items-start justify-between">
          <div className="pt-1">
            <p className="text-[11px] font-semibold text-[#7A7D85] uppercase tracking-[0.06em] mb-1.5">{label}</p>
            <p className="text-[22px] font-bold text-[#1A1D23] tracking-tight" style={{ fontFamily: 'Outfit' }}>{value}</p>
            {subtitle && <p className="text-[11px] text-[#9DA1A9] mt-0.5">{subtitle}</p>}
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#F5F5F0] flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
            <Icon className="w-[18px] h-[18px] text-[#5A5D65]" strokeWidth={1.75} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SectionHeader({ title, subtitle }) {
  return (
    <div className="mb-5">
      <h2 className="text-[15px] font-bold text-[#1A1D23] tracking-tight" style={{ fontFamily: 'Outfit' }}>{title}</h2>
      {subtitle && <p className="text-xs text-[#9DA1A9] mt-0.5">{subtitle}</p>}
    </div>
  );
}

export default function OverviewPage() {
  const [kpis, setKpis] = useState(null);
  const [timeSeries, setTimeSeries] = useState(null);
  const [demographics, setDemographics] = useState(null);
  const [perfData, setPerfData] = useState(null);

  useEffect(() => {
    dashboardAPI.overview().then(r => setKpis(r.data));
    dashboardAPI.timeSeries().then(r => setTimeSeries(r.data));
    dashboardAPI.demographics().then(r => setDemographics(r.data));
    dashboardAPI.performance().then(r => setPerfData(r.data));
  }, []);

  if (!kpis) return <div className="flex items-center justify-center h-[60vh]"><div className="w-7 h-7 border-[2.5px] border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;

  const deptData = demographics ? Object.entries(demographics.by_department).map(([name, value]) => ({ name: name.replace('Research & Development', 'R&D'), value })) : [];
  const attritionDeptData = demographics ? Object.entries(demographics.attrition_by_department).map(([name, rate]) => ({ name: name.replace('Research & Development', 'R&D'), rate: +(rate * 100).toFixed(1) })) : [];
  const genderData = demographics ? Object.entries(demographics.by_gender).map(([name, value]) => ({ name, value })) : [];
  const ageData = demographics ? Object.entries(demographics.by_age_group).map(([name, value]) => ({ name, value })) : [];
  const travelData = demographics ? Object.entries(demographics.by_business_travel).map(([name, value]) => ({ name: name.replace('_', ' '), value })) : [];

  const tenurePerf = timeSeries?.tenure_performance?.filter(d => d.employee_count > 3) || [];
  const careerProg = timeSeries?.career_progression?.filter(d => d.count > 3) || [];

  const overtimeData = perfData?.overtime_impact ? Object.entries(perfData.overtime_impact).map(([key, vals]) => ({
    label: key === 'Yes' ? 'Overtime' : 'Standard',
    performance: vals.PerformanceRating,
    satisfaction: vals.JobSatisfaction,
    balance: vals.WorkLifeBalance,
    attrition: +(vals.Attrition * 100).toFixed(1)
  })) : [];

  return (
    <div data-testid="overview-page">
      <div className="mb-7">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>
          Executive Overview
        </h1>
        <p className="text-sm text-[#7A7D85] mt-1">Real-time workforce insights powered by machine learning</p>
      </div>

      {/* KPI Row 1 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-3.5">
        <KpiCard icon={Users} label="Workforce Size" value={kpis.total_employees.toLocaleString()} subtitle={`Across ${kpis.departments} departments`} accent="bg-teal-500" delay={40} />
        <KpiCard icon={TrendingDown} label="Attrition Rate" value={`${(kpis.attrition_rate * 100).toFixed(1)}%`} subtitle={`${kpis.attrition_count} total departures`} accent="bg-rose-500" delay={80} />
        <KpiCard icon={DollarSign} label="Avg. Monthly Income" value={`$${kpis.avg_monthly_income.toLocaleString()}`} subtitle="Across all levels" accent="bg-violet-500" delay={120} />
        <KpiCard icon={Star} label="Performance Score" value={`${kpis.avg_performance_rating.toFixed(2)} / 4.0`} subtitle="Company average" accent="bg-amber-500" delay={160} />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-8">
        <KpiCard icon={Heart} label="Job Satisfaction" value={`${kpis.avg_job_satisfaction.toFixed(2)} / 4.0`} subtitle="Employee reported" accent="bg-pink-500" delay={200} />
        <KpiCard icon={Clock} label="Avg. Tenure" value={`${kpis.avg_years_at_company} years`} subtitle="At current company" accent="bg-blue-500" delay={240} />
        <KpiCard icon={Zap} label="Overtime Rate" value={`${(kpis.overtime_rate * 100).toFixed(1)}%`} subtitle="Working extra hours" accent="bg-orange-500" delay={280} />
        <KpiCard icon={GraduationCap} label="Avg. Training" value={`${kpis.avg_training} sessions`} subtitle="Per year per employee" accent="bg-cyan-500" delay={320} />
      </div>

      {/* Performance Trends */}
      <SectionHeader title="Performance & Satisfaction Over Time" subtitle="Tracking workforce trends across company tenure" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        <Card className="lg:col-span-2 bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '150ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Performance &amp; Satisfaction by Tenure</p>
            <ResponsiveContainer width="100%" height={270}>
              <LineChart data={tenurePerf}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="years" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} label={{ value: 'Years at Company', position: 'insideBottom', offset: -4, fontSize: 10, fill: '#9DA1A9' }} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} domain={[1.5, 4]} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)', padding: '8px 12px' }} />
                <Line type="monotone" dataKey="avg_performance" stroke="#0D9373" strokeWidth={2.5} dot={{ r: 2.5, fill: '#0D9373' }} name="Performance" />
                <Line type="monotone" dataKey="avg_satisfaction" stroke="#7C3AED" strokeWidth={2.5} dot={{ r: 2.5, fill: '#7C3AED' }} name="Satisfaction" />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '200ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Workforce by Department</p>
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie data={deptData} cx="50%" cy="50%" outerRadius={78} innerRadius={45} dataKey="value" paddingAngle={3} strokeWidth={0}>
                  {deptData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-1 justify-center">
              {deptData.map((d, i) => (
                <div key={d.name} className="flex items-center gap-1.5 text-[11px] text-[#7A7D85]">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: PALETTE[i % PALETTE.length] }} />
                  <span>{d.name}</span>
                  <span className="font-semibold text-[#1A1D23]">{d.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Demographics Row */}
      <SectionHeader title="Workforce Breakdown" subtitle="Demographic composition and diversity metrics" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '250ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Age Distribution</p>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={ageData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} />
                <Bar dataKey="value" fill="#0D9373" radius={[6, 6, 0, 0]} barSize={28} name="Employees" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '300ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Gender Split</p>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={genderData} cx="50%" cy="50%" outerRadius={65} innerRadius={38} dataKey="value" paddingAngle={4} strokeWidth={0}>
                  <Cell fill="#7C3AED" />
                  <Cell fill="#0D9373" />
                </Pie>
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-5 mt-1">
              {genderData.map((d, i) => (
                <div key={d.name} className="text-center">
                  <p className="text-lg font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{d.value}</p>
                  <p className="text-[11px] text-[#9DA1A9]">{d.name}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '350ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Business Travel</p>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={travelData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} width={90} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} />
                <Bar dataKey="value" fill="#E8864A" radius={[0, 6, 6, 0]} barSize={16} name="Employees" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Attrition + Career + Overtime */}
      <SectionHeader title="Risk & Compensation Insights" subtitle="Attrition patterns and overtime impact on workforce health" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '400ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Attrition Rate by Department</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={attritionDeptData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} unit="%" />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} width={80} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} formatter={(v) => `${v.toFixed(1)}%`} />
                <Bar dataKey="rate" fill="#EC4899" radius={[0, 6, 6, 0]} barSize={18} name="Attrition %" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '450ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Income Growth Over Career</p>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={careerProg}>
                <defs>
                  <linearGradient id="incGradNew" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="years" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} label={{ value: 'Years of Experience', position: 'insideBottom', offset: -4, fontSize: 10, fill: '#9DA1A9' }} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} formatter={(v) => `$${Math.round(v).toLocaleString()}`} />
                <Area type="monotone" dataKey="avg_income" stroke="#7C3AED" fill="url(#incGradNew)" strokeWidth={2.5} name="Avg. Income" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
