import { useState, useEffect } from 'react';
import { compensationAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { DollarSign, TrendingUp, Users, BarChart3, Scale, Award, PieChart as PieIcon } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, ScatterChart, Scatter, PieChart, Pie, Cell
} from 'recharts';

const C = { teal: '#0D9373', violet: '#7C3AED', orange: '#E8864A', blue: '#3B82F6', red: '#EF4444', green: '#22C55E', amber: '#F59E0B' };
const COLORS = ['#0D9373', '#7C3AED', '#E8864A', '#3B82F6', '#EF4444', '#22C55E', '#F59E0B', '#EC4899', '#6366F1'];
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

export default function CompensationPage() {
  const [data, setData] = useState(null);

  useEffect(() => { compensationAPI.analytics().then(r => setData(r.data)); }, []);

  if (!data) return <div className="flex items-center justify-center h-[60vh]"><div className="w-7 h-7 border-[2.5px] border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;

  const payBands = (data.pay_bands || []).map(b => ({
    level: `Level ${b.level}`,
    mean: Math.round(b.mean),
    median: Math.round(b.median),
    min: Math.round(b.min),
    max: Math.round(b.max),
    count: b.count
  }));

  const payByRole = (data.pay_by_role || []).map(r => ({
    role: r.role?.length > 16 ? r.role.slice(0, 16) + '...' : r.role,
    fullRole: r.role,
    mean: Math.round(r.mean),
    median: Math.round(r.median),
    count: r.count
  })).sort((a, b) => b.mean - a.mean);

  const hikeData = Object.entries(data.salary_hike_distribution || {})
    .map(([k, v]) => ({ hike: `${k}%`, count: v }))
    .sort((a, b) => parseInt(a.hike) - parseInt(b.hike));

  const genderGap = Object.entries(data.gender_pay_gap || {}).map(([role, info]) => ({
    role: role?.length > 20 ? role.slice(0, 20) + '..' : role,
    male: info.male_avg,
    female: info.female_avg,
    gap: info.gap_percent
  })).sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap));

  const perfIncome = Object.entries(data.income_by_performance || {}).map(([k, v]) => ({
    rating: `Rating ${k}`,
    mean: Math.round(v.mean || 0),
    median: Math.round(v.median || 0)
  }));

  const stockData = Object.entries(data.stock_by_level || {}).map(([k, v]) => ({
    level: `Level ${k}`,
    avgStock: v
  }));

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>Compensation Analytics</h1>
        <p className="text-sm text-[#9DA1A9] mt-1">Pay equity, compensation benchmarks, and compensation distribution insights</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <KPICard icon={DollarSign} label="Average Salary" value={`$${data.avg_salary?.toLocaleString()}`} sub="monthly" color={C.teal} />
        <KPICard icon={BarChart3} label="Median Salary" value={`$${data.median_salary?.toLocaleString()}`} sub="monthly" color={C.violet} />
        <KPICard icon={TrendingUp} label="Total Payroll" value={`$${(data.total_payroll / 1000000)?.toFixed(2)}M`} sub="monthly cost" color={C.orange} />
        <KPICard icon={Scale} label="Salary Range" value={`$${data.salary_range?.min?.toLocaleString()} - $${data.salary_range?.max?.toLocaleString()}`} color={C.blue} />
      </div>

      {/* Pay Bands & Pay by Role */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Pay Bands by Job Level</p>
            <p className="text-[11px] text-[#9DA1A9] mb-4">Mean and median monthly income per level</p>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={payBands}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="level" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                <Tooltip contentStyle={tipStyle} formatter={(v) => `$${v.toLocaleString()}`} />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="mean" fill={C.teal} radius={[4, 4, 0, 0]} barSize={20} name="Mean" />
                <Bar dataKey="median" fill={C.violet} radius={[4, 4, 0, 0]} barSize={20} name="Median" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Compensation by Role</p>
            <p className="text-[11px] text-[#9DA1A9] mb-4">Average monthly income by job role</p>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={payByRole} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                <YAxis dataKey="role" type="category" tick={{ fontSize: 9, fill: '#7A7D85' }} axisLine={false} tickLine={false} width={130} />
                <Tooltip contentStyle={tipStyle} formatter={(v) => `$${v.toLocaleString()}`} />
                <Bar dataKey="mean" fill={C.teal} radius={[0, 6, 6, 0]} barSize={14} name="Avg Income" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Gender Pay Gap */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl mb-6 animate-fade-up">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide">Gender Pay Gap Analysis</p>
              <p className="text-[11px] text-[#9DA1A9]">Average male vs female salary by role (positive gap = male earns more)</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={genderGap}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
              <XAxis dataKey="role" tick={{ fontSize: 9, fill: '#9DA1A9' }} axisLine={false} tickLine={false} angle={-30} textAnchor="end" height={60} />
              <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
              <Tooltip contentStyle={tipStyle} formatter={(v) => `$${Math.round(v).toLocaleString()}`} />
              <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
              <Bar dataKey="male" fill={C.blue} radius={[4, 4, 0, 0]} barSize={16} name="Male Avg" />
              <Bar dataKey="female" fill={C.violet} radius={[4, 4, 0, 0]} barSize={16} name="Female Avg" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Salary Hike Distribution */}
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Salary Hike Distribution</p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={hikeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="hike" tick={{ fontSize: 9, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tipStyle} />
                <Bar dataKey="count" fill={C.orange} radius={[4, 4, 0, 0]} barSize={18} name="Employees" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Income by Performance */}
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Income vs Performance</p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={perfIncome}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="rating" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v/1000).toFixed(0)}k`} />
                <Tooltip contentStyle={tipStyle} formatter={(v) => `$${v.toLocaleString()}`} />
                <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
                <Bar dataKey="mean" fill={C.teal} radius={[4, 4, 0, 0]} barSize={25} name="Mean" />
                <Bar dataKey="median" fill={C.blue} radius={[4, 4, 0, 0]} barSize={25} name="Median" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Stock Options */}
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Stock Options by Level</p>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={stockData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="level" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tipStyle} formatter={(v) => v.toFixed(2)} />
                <Bar dataKey="avgStock" fill={C.violet} radius={[4, 4, 0, 0]} barSize={30} name="Avg Stock Level" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Pay Bands Detail Table */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
        <CardContent className="p-5">
          <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Detailed Pay Band Ranges</p>
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead>
                <tr className="border-b border-[#ECECEA]">
                  <th className="text-left py-2 text-[#9DA1A9] font-semibold">Level</th>
                  <th className="text-right py-2 text-[#9DA1A9] font-semibold">Count</th>
                  <th className="text-right py-2 text-[#9DA1A9] font-semibold">Min</th>
                  <th className="text-right py-2 text-[#9DA1A9] font-semibold">Median</th>
                  <th className="text-right py-2 text-[#9DA1A9] font-semibold">Mean</th>
                  <th className="text-right py-2 text-[#9DA1A9] font-semibold">Max</th>
                  <th className="text-right py-2 text-[#9DA1A9] font-semibold">Range</th>
                </tr>
              </thead>
              <tbody>
                {payBands.map((b, i) => (
                  <tr key={i} className="border-b border-[#ECECEA]/50 hover:bg-[#F5F5F0]/30">
                    <td className="py-2.5 font-medium text-[#1A1D23]">{b.level}</td>
                    <td className="text-right text-[#5A5D65]">{b.count}</td>
                    <td className="text-right text-[#5A5D65]">${b.min.toLocaleString()}</td>
                    <td className="text-right text-[#5A5D65]">${b.median.toLocaleString()}</td>
                    <td className="text-right font-semibold text-[#1A1D23]">${b.mean.toLocaleString()}</td>
                    <td className="text-right text-[#5A5D65]">${b.max.toLocaleString()}</td>
                    <td className="text-right text-[#9DA1A9]">${(b.max - b.min).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
