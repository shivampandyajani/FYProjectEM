import { useState, useEffect } from 'react';
import { workforceAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Users, Building, GraduationCap, Calendar, TrendingUp, UserCheck, Globe, Layers } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area
} from 'recharts';

const C = { teal: '#0D9373', violet: '#7C3AED', orange: '#E8864A', blue: '#3B82F6', red: '#EF4444', green: '#22C55E', amber: '#F59E0B' };
const COLORS = ['#0D9373', '#7C3AED', '#E8864A', '#3B82F6', '#EF4444', '#22C55E', '#F59E0B', '#EC4899'];
const tipStyle = { fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' };

function KPICard({ icon: Icon, label, value, sub, color = '#0D9373' }) {
  return (
    <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${color}15` }}>
            <Icon className="w-5 h-5" style={{ color }} strokeWidth={1.75} />
          </div>
          <div>
            <p className="text-[11px] text-[#9DA1A9]">{label}</p>
            <p className="text-xl font-extrabold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{value}</p>
            {sub && <p className="text-[10px] text-[#C4C9D2]">{sub}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function WorkforcePage() {
  const [data, setData] = useState(null);

  useEffect(() => { workforceAPI.analytics().then(r => setData(r.data)); }, []);

  if (!data) return <div className="flex items-center justify-center h-[60vh]"><div className="w-7 h-7 border-[2.5px] border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;

  const ageData = Object.entries(data.age_distribution || {}).map(([k, v]) => ({ age: k, count: v }));
  const tenureData = Object.entries(data.tenure_distribution || {}).map(([k, v]) => ({ tenure: k, count: v }));
  const eduData = Object.entries(data.education_distribution || {}).map(([k, v]) => ({ name: k, value: v }));
  const levelData = Object.entries(data.job_level_pyramid || {}).map(([k, v]) => ({
    level: `Level ${k}`,
    count: v,
    avgIncome: data.job_level_avg_income?.[k] || 0
  }));
  const turnoverData = Object.entries(data.turnover_by_tenure || {}).map(([k, v]) => ({ tenure: k, rate: +(v * 100).toFixed(1) }));
  const genderData = Object.entries(data.gender_ratio || {}).map(([k, v]) => ({ name: k, value: v }));

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>Workforce Analytics</h1>
        <p className="text-sm text-[#9DA1A9] mt-1">Workforce planning, demographics and organizational health metrics</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <KPICard icon={Users} label="Total Headcount" value={data.total_headcount?.toLocaleString()} color={C.teal} />
        <KPICard icon={Calendar} label="Average Age" value={data.avg_age} sub="years" color={C.violet} />
        <KPICard icon={TrendingUp} label="Average Tenure" value={`${data.avg_tenure}y`} sub="at company" color={C.orange} />
        <KPICard icon={UserCheck} label="Gender Split" value={`${data.gender_ratio?.Male || 0}M / ${data.gender_ratio?.Female || 0}F`} color={C.blue} />
      </div>

      {/* Department Breakdown */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl mb-6 animate-fade-up">
        <CardContent className="p-5">
          <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Department Breakdown</p>
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead>
                <tr className="border-b border-[#ECECEA]">
                  <th className="text-left py-2 text-[#9DA1A9] font-semibold">Department</th>
                  <th className="text-right py-2 text-[#9DA1A9] font-semibold">Headcount</th>
                  <th className="text-right py-2 text-[#9DA1A9] font-semibold">Avg Salary</th>
                  <th className="text-right py-2 text-[#9DA1A9] font-semibold">Avg Age</th>
                  <th className="text-right py-2 text-[#9DA1A9] font-semibold">Avg Tenure</th>
                  <th className="text-right py-2 text-[#9DA1A9] font-semibold">Avg Perf</th>
                  <th className="text-right py-2 text-[#9DA1A9] font-semibold">Attrition</th>
                </tr>
              </thead>
              <tbody>
                {(data.department_breakdown || []).map((dept, i) => (
                  <tr key={i} className="border-b border-[#ECECEA]/50 hover:bg-[#F5F5F0]/30">
                    <td className="py-2.5 font-medium text-[#1A1D23]">{dept.department}</td>
                    <td className="text-right text-[#5A5D65] font-semibold">{dept.headcount}</td>
                    <td className="text-right text-[#5A5D65]">${Math.round(dept.avg_salary).toLocaleString()}</td>
                    <td className="text-right text-[#5A5D65]">{dept.avg_age?.toFixed(1)}</td>
                    <td className="text-right text-[#5A5D65]">{dept.avg_tenure?.toFixed(1)}y</td>
                    <td className="text-right text-[#5A5D65]">{dept.avg_performance?.toFixed(2)}</td>
                    <td className="text-right">
                      <Badge className={`text-[10px] ${dept.attrition_rate > 0.2 ? 'bg-red-50 text-red-600' : dept.attrition_rate > 0.15 ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'}`}>
                        {(dept.attrition_rate * 100).toFixed(1)}%
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* Age Distribution */}
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Age Distribution</p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={ageData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="age" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tipStyle} />
                <Bar dataKey="count" fill={C.teal} radius={[4, 4, 0, 0]} barSize={30} name="Employees" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Tenure Distribution */}
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Tenure Distribution</p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={tenureData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="tenure" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tipStyle} />
                <Bar dataKey="count" fill={C.violet} radius={[4, 4, 0, 0]} barSize={40} name="Employees" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Education */}
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Education Distribution</p>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={eduData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" paddingAngle={3}>
                  {eduData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={tipStyle} />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Gender Split */}
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Gender Distribution</p>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={genderData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" paddingAngle={3}>
                  {genderData.map((_, i) => <Cell key={i} fill={[C.teal, C.violet][i % 2]} />)}
                </Pie>
                <Tooltip contentStyle={tipStyle} />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Turnover by Tenure */}
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Turnover by Tenure</p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={turnoverData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="tenure" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={tipStyle} formatter={(v) => `${v}%`} />
                <Bar dataKey="rate" fill={C.red} radius={[4, 4, 0, 0]} barSize={30} name="Attrition Rate" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Job Level Pyramid */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
        <CardContent className="p-5">
          <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Organization Pyramid by Job Level</p>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={levelData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
              <YAxis dataKey="level" type="category" tick={{ fontSize: 10, fill: '#7A7D85' }} axisLine={false} tickLine={false} width={70} />
              <Tooltip contentStyle={tipStyle} formatter={(v, name) => name === 'count' ? `${v} employees` : `$${Math.round(v).toLocaleString()}`} />
              <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
              <Bar dataKey="count" fill={C.teal} radius={[0, 6, 6, 0]} barSize={20} name="Headcount" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
