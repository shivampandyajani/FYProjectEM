import { useState, useEffect } from 'react';
import { dashboardAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, LineChart, Line
} from 'recharts';

const C = { teal: '#0D9373', violet: '#7C3AED', orange: '#E8864A', pink: '#EC4899', blue: '#3B82F6', muted: '#C4C9D2' };

export default function PerformancePage() {
  const [data, setData] = useState(null);
  const [tsData, setTsData] = useState(null);

  useEffect(() => {
    dashboardAPI.performance().then(r => setData(r.data));
    dashboardAPI.timeSeries().then(r => setTsData(r.data));
  }, []);

  if (!data) return <div className="flex items-center justify-center h-[60vh]"><div className="w-7 h-7 border-[2.5px] border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;

  const perfDist = Object.entries(data.performance_distribution).map(([k, v]) => ({
    label: k === '1' ? 'Needs Improvement' : k === '2' ? 'Meets Some' : k === '3' ? 'Meets Expectations' : 'Exceeds',
    count: v
  }));

  const deptSat = Object.entries(data.satisfaction_by_department).map(([dept, vals]) => ({
    department: dept.replace('Research & Development', 'R&D'),
    'Job Satisfaction': vals.JobSatisfaction,
    'Environment': vals.EnvironmentSatisfaction,
    'Work-Life': vals.WorkLifeBalance,
    'Performance': vals.PerformanceRating
  }));

  const incomeData = Object.entries(data.income_by_role).map(([role, vals]) => ({
    role: role.length > 18 ? role.substring(0, 16) + '..' : role,
    avg: Math.round(vals.mean), min: Math.round(vals.min), max: Math.round(vals.max)
  })).sort((a, b) => b.avg - a.avg);

  const overtimeData = Object.entries(data.overtime_impact).map(([key, vals]) => ({
    group: key === 'Yes' ? 'Works Overtime' : 'Standard Hours',
    Performance: vals.PerformanceRating,
    Satisfaction: vals.JobSatisfaction,
    'Work-Life Balance': vals.WorkLifeBalance,
    'Attrition Rate': +(vals.Attrition * 100).toFixed(1)
  }));

  const careerData = tsData?.career_progression?.filter(d => d.count > 3) || [];
  const hikeData = Object.entries(data.hike_by_performance).map(([k, v]) => ({
    rating: k === '1' ? 'Low' : k === '2' ? 'Below Avg' : k === '3' ? 'Good' : 'Excellent',
    hike: v
  }));

  return (
    <div data-testid="performance-page">
      <div className="mb-7">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>Performance Analytics</h1>
        <p className="text-sm text-[#9DA1A9] mt-1">Deep insights into workforce performance, satisfaction, and compensation</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Performance Rating Breakdown</p>
            <p className="text-[11px] text-[#9DA1A9] mb-4">Distribution of employee performance scores</p>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={perfDist}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} />
                <Bar dataKey="count" fill={C.teal} radius={[6, 6, 0, 0]} barSize={36} name="Employees" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '50ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Department Satisfaction Radar</p>
            <p className="text-[11px] text-[#9DA1A9] mb-4">Cross-department satisfaction comparison</p>
            <ResponsiveContainer width="100%" height={240}>
              <RadarChart data={deptSat}>
                <PolarGrid stroke="#ECECEA" />
                <PolarAngleAxis dataKey="department" tick={{ fontSize: 10, fill: '#7A7D85' }} />
                <PolarRadiusAxis tick={{ fontSize: 8, fill: '#C4C9D2' }} domain={[0, 4]} />
                <Radar name="Satisfaction" dataKey="Job Satisfaction" stroke={C.teal} fill={C.teal} fillOpacity={0.12} strokeWidth={2} />
                <Radar name="Performance" dataKey="Performance" stroke={C.violet} fill={C.violet} fillOpacity={0.08} strokeWidth={2} />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Career Progression + Salary Hike */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card className="lg:col-span-2 bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '100ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Career Income Trajectory</p>
            <p className="text-[11px] text-[#9DA1A9] mb-4">How compensation grows over years of experience</p>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={careerData}>
                <defs>
                  <linearGradient id="careerG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={C.violet} stopOpacity={0.2} />
                    <stop offset="95%" stopColor={C.violet} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="years" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} formatter={(v) => `$${Math.round(v).toLocaleString()}`} />
                <Area type="monotone" dataKey="avg_income" stroke={C.violet} fill="url(#careerG)" strokeWidth={2.5} name="Avg. Income" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '150ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Salary Hike by Rating</p>
            <p className="text-[11px] text-[#9DA1A9] mb-4">Average raise tied to performance level</p>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={hikeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="rating" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} formatter={(v) => `${v}%`} />
                <Bar dataKey="hike" fill={C.orange} radius={[6, 6, 0, 0]} barSize={32} name="Avg. Hike %" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Income by Role + Overtime */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '200ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Compensation by Role</p>
            <p className="text-[11px] text-[#9DA1A9] mb-4">Average monthly income across positions</p>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={incomeData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                <YAxis dataKey="role" type="category" tick={{ fontSize: 10, fill: '#7A7D85' }} axisLine={false} tickLine={false} width={110} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} formatter={(v) => `$${v.toLocaleString()}`} />
                <Bar dataKey="avg" fill={C.teal} radius={[0, 6, 6, 0]} barSize={14} name="Avg. Income" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '250ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Overtime Impact Analysis</p>
            <p className="text-[11px] text-[#9DA1A9] mb-4">How overtime affects satisfaction, performance, and retention</p>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={overtimeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="group" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' }} />
                <Bar dataKey="Performance" fill={C.teal} radius={[6, 6, 0, 0]} barSize={18} />
                <Bar dataKey="Satisfaction" fill={C.violet} radius={[6, 6, 0, 0]} barSize={18} />
                <Bar dataKey="Work-Life Balance" fill={C.blue} radius={[6, 6, 0, 0]} barSize={18} />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10, paddingTop: 8 }} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
