import { useState, useEffect } from 'react';
import { dashboardAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';

const C = { teal: '#0D9373', violet: '#7C3AED', orange: '#E8864A', pink: '#EC4899', blue: '#3B82F6', red: '#EF4444' };
const tipStyle = { fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)', padding: '6px 10px' };

export default function AttritionPage() {
  const [data, setData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => { dashboardAPI.attrition().then(r => setData(r.data)); }, []);

  if (!data) return <div className="flex items-center justify-center h-[60vh]"><div className="w-7 h-7 border-[2.5px] border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;

  const ageData = Object.entries(data.attrition_by_age).map(([k, v]) => ({ group: k, rate: +(v * 100).toFixed(1) }));
  const tenureData = Object.entries(data.attrition_by_tenure).map(([k, v]) => ({ tenure: k, rate: +(v * 100).toFixed(1) }));
  const travelData = Object.entries(data.attrition_by_travel).map(([k, v]) => ({ name: k.replace('_', ' '), value: +(v * 100).toFixed(1) }));
  const satData = Object.entries(data.attrition_by_satisfaction).map(([k, v]) => ({ level: k === '1' ? 'Low' : k === '2' ? 'Medium' : k === '3' ? 'High' : 'Very High', rate: +(v * 100).toFixed(1) }));
  const otData = Object.entries(data.attrition_by_overtime).map(([k, v]) => ({ name: k === 'Yes' ? 'Overtime' : 'No Overtime', value: +(v * 100).toFixed(1) }));

  return (
    <div data-testid="attrition-page">
      <div className="mb-7">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>Attrition Risk Analysis</h1>
        <p className="text-sm text-[#9DA1A9] mt-1">Identify patterns and employees at highest risk of departure</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Attrition by Age Group</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={ageData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="group" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={tipStyle} formatter={(v) => `${v}%`} />
                <Bar dataKey="rate" fill={C.pink} radius={[6, 6, 0, 0]} barSize={30} name="Attrition %" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '50ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Attrition by Tenure</p>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={tenureData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="tenure" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={tipStyle} formatter={(v) => `${v}%`} />
                <Bar dataKey="rate" fill={C.violet} radius={[6, 6, 0, 0]} barSize={30} name="Attrition %" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '100ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Overtime Impact</p>
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie data={otData} cx="50%" cy="50%" outerRadius={70} innerRadius={38} dataKey="value" paddingAngle={4} strokeWidth={0}
                  label={({ name, value }) => `${value}%`}>
                  <Cell fill={C.red} /><Cell fill={C.teal} />
                </Pie>
                <Tooltip contentStyle={tipStyle} formatter={(v) => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 text-[11px] text-[#7A7D85]">
              <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-red-500" />Overtime</span>
              <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-teal-600" />Standard</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '150ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Travel Frequency</p>
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={travelData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} unit="%" />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} width={95} />
                <Tooltip contentStyle={tipStyle} formatter={(v) => `${v}%`} />
                <Bar dataKey="value" fill={C.orange} radius={[0, 6, 6, 0]} barSize={16} name="Attrition %" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '200ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Satisfaction Level</p>
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={satData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                <XAxis dataKey="level" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip contentStyle={tipStyle} formatter={(v) => `${v}%`} />
                <Bar dataKey="rate" fill={C.blue} radius={[6, 6, 0, 0]} barSize={26} name="Attrition %" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* High Risk Table */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '250ms' }}>
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <ShieldAlert className="w-4 h-4 text-red-500" strokeWidth={1.75} />
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide">High-Risk Employees</p>
            <Badge className="ml-2 bg-red-50 text-red-600 border-red-200/50 text-[10px]">{data.high_risk_employees?.length || 0} flagged</Badge>
          </div>
          {data.high_risk_employees?.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#FAFAF8]">
                    {['ID', 'Role', 'Department', 'Risk Score', 'Satisfaction', 'Overtime', 'Tenure'].map(h => (
                      <TableHead key={h} className="text-[10px] uppercase text-[#9DA1A9] font-semibold tracking-wider">{h}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.high_risk_employees.map((emp) => (
                    <TableRow key={emp.employee_number} className="cursor-pointer hover:bg-red-50/40 transition-colors" onClick={() => navigate(`/employee/${emp.employee_number}`)}>
                      <TableCell className="text-[13px] font-semibold text-[#1A1D23]">#{emp.employee_number}</TableCell>
                      <TableCell className="text-[13px] text-[#5A5D65]">{emp.job_role}</TableCell>
                      <TableCell className="text-[13px] text-[#5A5D65]">{emp.department}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-14 h-1.5 bg-[#ECECEA] rounded-full overflow-hidden">
                            <div className="h-full bg-red-500 rounded-full transition-all" style={{ width: `${(emp.risk_score || 0) * 100}%` }} />
                          </div>
                          <span className="text-[11px] font-bold text-red-600">{((emp.risk_score || 0) * 100).toFixed(0)}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-[13px] text-[#5A5D65]">{emp.job_satisfaction}/4</TableCell>
                      <TableCell><span className={`text-[11px] font-medium ${emp.overtime === 'Yes' ? 'text-amber-600' : 'text-[#9DA1A9]'}`}>{emp.overtime}</span></TableCell>
                      <TableCell className="text-[13px] text-[#5A5D65]">{emp.years_at_company}y</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : <p className="text-sm text-[#9DA1A9] text-center py-8">No high-risk employees identified by current models</p>}
        </CardContent>
      </Card>
    </div>
  );
}
