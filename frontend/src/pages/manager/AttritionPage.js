import { useState, useEffect } from 'react';
import { dashboardAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Shield, ShieldAlert } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';

const COLORS = ['#1E3A8A', '#3B82F6', '#60A5FA', '#93C5FD', '#BFDBFE'];
const RISK_COLORS = { Low: '#059669', Medium: '#D97706', High: '#DC2626' };

export default function AttritionPage() {
  const [data, setData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    dashboardAPI.attrition().then(r => setData(r.data));
  }, []);

  if (!data) return <div className="flex items-center justify-center h-96"><div className="w-8 h-8 border-2 border-blue-900 border-t-transparent rounded-full animate-spin" /></div>;

  const ageData = Object.entries(data.attrition_by_age).map(([k, v]) => ({ group: k, rate: +(v * 100).toFixed(1) }));
  const tenureData = Object.entries(data.attrition_by_tenure).map(([k, v]) => ({ tenure: k, rate: +(v * 100).toFixed(1) }));
  const travelData = Object.entries(data.attrition_by_travel).map(([k, v]) => ({ name: k.replace('_', ' '), value: +(v * 100).toFixed(1) }));
  const satisfactionData = Object.entries(data.attrition_by_satisfaction).map(([k, v]) => ({
    level: k === '1' ? 'Low' : k === '2' ? 'Medium' : k === '3' ? 'High' : 'Very High',
    rate: +(v * 100).toFixed(1)
  }));
  const overtimeData = Object.entries(data.attrition_by_overtime).map(([k, v]) => ({ name: k === 'Yes' ? 'Overtime' : 'No Overtime', value: +(v * 100).toFixed(1) }));

  return (
    <div data-testid="attrition-page">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900" style={{ fontFamily: 'Manrope' }}>Attrition Risk Analysis</h1>
        <p className="text-sm text-slate-500 mt-1">Identify patterns and employees at risk of leaving</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* By Age Group */}
        <Card className="bg-white border border-slate-200 animate-fade-up">
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Attrition by Age Group</h3>
            <p className="text-xs text-slate-500 mb-4">Which age groups are most likely to leave</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={ageData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="group" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} formatter={(v) => `${v}%`} />
                <Bar dataKey="rate" fill="#1E3A8A" radius={[4, 4, 0, 0]} barSize={32} name="Attrition Rate" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* By Tenure */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '50ms' }}>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Attrition by Company Tenure</h3>
            <p className="text-xs text-slate-500 mb-4">How long employees stay before leaving</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={tenureData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="tenure" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} formatter={(v) => `${v}%`} />
                <Bar dataKey="rate" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={32} name="Attrition Rate" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Overtime Impact */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '100ms' }}>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Overtime Impact</h3>
            <p className="text-xs text-slate-500 mb-4">Overtime vs attrition correlation</p>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={overtimeData} cx="50%" cy="50%" outerRadius={75} innerRadius={40} dataKey="value" paddingAngle={3} label={({ name, value }) => `${name}: ${value}%`}>
                  {overtimeData.map((_, i) => <Cell key={i} fill={i === 0 ? '#DC2626' : '#059669'} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} formatter={(v) => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Business Travel */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '150ms' }}>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Travel Frequency</h3>
            <p className="text-xs text-slate-500 mb-4">Travel impact on retention</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={travelData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} width={100} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} formatter={(v) => `${v}%`} />
                <Bar dataKey="value" fill="#1E3A8A" radius={[0, 4, 4, 0]} barSize={18} name="Attrition Rate" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Satisfaction */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '200ms' }}>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Job Satisfaction</h3>
            <p className="text-xs text-slate-500 mb-4">Satisfaction level vs leaving rate</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={satisfactionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis dataKey="level" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} formatter={(v) => `${v}%`} />
                <Bar dataKey="rate" fill="#D97706" radius={[4, 4, 0, 0]} barSize={28} name="Attrition Rate" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* High Risk Table */}
      <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '250ms' }}>
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <ShieldAlert className="w-4.5 h-4.5 text-red-600" />
            <h3 className="text-sm font-semibold text-slate-800" style={{ fontFamily: 'Manrope' }}>High-Risk Employees</h3>
          </div>
          {data.high_risk_employees?.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50">
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">ID</TableHead>
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">Role</TableHead>
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">Department</TableHead>
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">Risk Score</TableHead>
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">Satisfaction</TableHead>
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">Overtime</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.high_risk_employees.map((emp) => (
                    <TableRow key={emp.employee_number} className="cursor-pointer hover:bg-red-50/50 transition-colors" onClick={() => navigate(`/employee/${emp.employee_number}`)}>
                      <TableCell className="text-sm font-medium text-slate-800">#{emp.employee_number}</TableCell>
                      <TableCell className="text-sm text-slate-600">{emp.job_role}</TableCell>
                      <TableCell className="text-sm text-slate-600">{emp.department}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-red-500 rounded-full" style={{ width: `${(emp.risk_score || 0) * 100}%` }} />
                          </div>
                          <span className="text-xs font-medium text-red-700">{((emp.risk_score || 0) * 100).toFixed(0)}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">{emp.job_satisfaction}/4</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={emp.overtime === 'Yes' ? 'bg-red-50 text-red-700 border-red-200 text-xs' : 'bg-slate-50 text-slate-600 border-slate-200 text-xs'}>
                          {emp.overtime}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-sm text-slate-500 text-center py-8">No high-risk employees identified</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
