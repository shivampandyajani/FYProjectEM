import { useState, useEffect } from 'react';
import { dashboardAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';

const COLORS = { primary: '#1E3A8A', secondary: '#3B82F6', light: '#93C5FD', accent: '#059669', warn: '#D97706' };

export default function PerformancePage() {
  const [data, setData] = useState(null);
  const [tsData, setTsData] = useState(null);

  useEffect(() => {
    dashboardAPI.performance().then(r => setData(r.data));
    dashboardAPI.timeSeries().then(r => setTsData(r.data));
  }, []);

  if (!data) return <div className="flex items-center justify-center h-96"><div className="w-8 h-8 border-2 border-blue-900 border-t-transparent rounded-full animate-spin" /></div>;

  const perfDist = Object.entries(data.performance_distribution).map(([k, v]) => ({
    rating: `Rating ${k}`, count: v, label: k === '1' ? 'Needs Improvement' : k === '2' ? 'Meets Some' : k === '3' ? 'Meets All' : 'Exceeds'
  }));

  const deptSatisfaction = Object.entries(data.satisfaction_by_department).map(([dept, vals]) => ({
    department: dept.replace('Research & Development', 'R&D'),
    'Job Satisfaction': vals.JobSatisfaction,
    'Environment': vals.EnvironmentSatisfaction,
    'Work-Life Balance': vals.WorkLifeBalance,
    'Performance': vals.PerformanceRating
  }));

  const incomeData = Object.entries(data.income_by_role).map(([role, vals]) => ({
    role: role.length > 16 ? role.substring(0, 14) + '...' : role,
    avg: Math.round(vals.mean), min: Math.round(vals.min), max: Math.round(vals.max)
  })).sort((a, b) => b.avg - a.avg);

  const overtimeData = Object.entries(data.overtime_impact).map(([key, vals]) => ({
    overtime: key === 'Yes' ? 'Works Overtime' : 'No Overtime',
    Performance: vals.PerformanceRating,
    Satisfaction: vals.JobSatisfaction,
    'Work-Life': vals.WorkLifeBalance,
    'Attrition %': (vals.Attrition * 100)
  }));

  const careerData = tsData?.career_progression?.filter(d => d.count > 3) || [];

  return (
    <div data-testid="performance-page">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900" style={{ fontFamily: 'Manrope' }}>Performance Analytics</h1>
        <p className="text-sm text-slate-500 mt-1">Deep dive into workforce performance, satisfaction, and compensation patterns</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Performance Distribution */}
        <Card className="bg-white border border-slate-200 animate-fade-up">
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Performance Rating Distribution</h3>
            <p className="text-xs text-slate-500 mb-4">How employees score across the rating scale</p>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={perfDist}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} />
                <Bar dataKey="count" fill={COLORS.primary} radius={[4, 4, 0, 0]} barSize={40} name="Employees" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Department Satisfaction Radar */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '50ms' }}>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Department Satisfaction Comparison</h3>
            <p className="text-xs text-slate-500 mb-4">Average satisfaction scores across departments</p>
            <ResponsiveContainer width="100%" height={240}>
              <RadarChart data={deptSatisfaction}>
                <PolarGrid stroke="#E2E8F0" />
                <PolarAngleAxis dataKey="department" tick={{ fontSize: 10, fill: '#64748B' }} />
                <PolarRadiusAxis tick={{ fontSize: 9, fill: '#94A3B8' }} domain={[0, 4]} />
                <Radar name="Job Satisfaction" dataKey="Job Satisfaction" stroke={COLORS.primary} fill={COLORS.primary} fillOpacity={0.15} strokeWidth={2} />
                <Radar name="Performance" dataKey="Performance" stroke={COLORS.accent} fill={COLORS.accent} fillOpacity={0.1} strokeWidth={2} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Career Progression */}
      <Card className="bg-white border border-slate-200 mb-6 animate-fade-up" style={{ animationDelay: '100ms' }}>
        <CardContent className="p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Career Income Progression</h3>
          <p className="text-xs text-slate-500 mb-4">Average monthly income trajectory over total working years</p>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={careerData}>
              <defs>
                <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.15} />
                  <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="years" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} label={{ value: 'Years of Experience', position: 'insideBottom', offset: -5, fontSize: 11, fill: '#94A3B8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} formatter={(v) => `$${Math.round(v).toLocaleString()}`} />
              <Area type="monotone" dataKey="avg_income" stroke={COLORS.primary} fill="url(#incGrad)" strokeWidth={2} name="Avg. Income" />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Income by Role */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '150ms' }}>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Average Income by Role</h3>
            <p className="text-xs text-slate-500 mb-4">Monthly compensation comparison across job roles</p>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={incomeData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                <YAxis dataKey="role" type="category" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} width={110} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} formatter={(v) => `$${v.toLocaleString()}`} />
                <Bar dataKey="avg" fill={COLORS.primary} radius={[0, 4, 4, 0]} barSize={16} name="Avg. Income" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Overtime Impact */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '200ms' }}>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Overtime Impact Analysis</h3>
            <p className="text-xs text-slate-500 mb-4">How overtime affects performance, satisfaction, and retention</p>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={overtimeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="overtime" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} />
                <Bar dataKey="Performance" fill={COLORS.primary} radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="Satisfaction" fill={COLORS.secondary} radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="Work-Life" fill={COLORS.light} radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
