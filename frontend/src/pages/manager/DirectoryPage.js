import { useState, useEffect } from 'react';
import { employeeAPI } from '../../lib/api';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Search, ChevronRight, Shield, AlertTriangle, ShieldAlert, Users, Filter } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';

function RiskBadge({ level }) {
  if (!level) return null;
  const cfg = {
    Low: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/50', icon: Shield },
    Medium: { cls: 'bg-amber-50 text-amber-700 border-amber-200/50', icon: AlertTriangle },
    High: { cls: 'bg-red-50 text-red-700 border-red-200/50', icon: ShieldAlert },
  };
  const c = cfg[level] || cfg.Low;
  return (
    <Badge variant="outline" className={`${c.cls} text-[11px] font-medium px-2 py-0.5 gap-1 border`}>
      <c.icon className="w-3 h-3" /> {level}
    </Badge>
  );
}

export default function DirectoryPage() {
  const [employees, setEmployees] = useState([]);
  const [filters, setFilters] = useState(null);
  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('');
  const [role, setRole] = useState('');
  const [risk, setRisk] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => { employeeAPI.filters().then(r => setFilters(r.data)); }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    if (dept && dept !== 'all') params.department = dept;
    if (role && role !== 'all') params.job_role = role;
    if (risk && risk !== 'all') params.risk_level = risk;
    const timer = setTimeout(() => {
      employeeAPI.list(params).then(r => { setEmployees(r.data); setLoading(false); });
    }, 250);
    return () => clearTimeout(timer);
  }, [search, dept, role, risk]);

  const stats = {
    total: employees.length,
    highRisk: employees.filter(e => e.risk_level === 'High').length,
    avgPerf: employees.length ? (employees.reduce((s, e) => s + e.performance_rating, 0) / employees.length).toFixed(2) : '0',
  };

  return (
    <div data-testid="directory-page">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>Employee Directory</h1>
          <p className="text-sm text-[#9DA1A9] mt-1">Search and explore employee profiles across the organization</p>
        </div>
        <div className="hidden lg:flex items-center gap-4 text-xs">
          <div className="px-3 py-1.5 bg-white/80 rounded-lg"><span className="text-[#9DA1A9]">Total</span> <span className="font-bold text-[#1A1D23] ml-1">{stats.total}</span></div>
          <div className="px-3 py-1.5 bg-red-50 rounded-lg"><span className="text-red-400">High Risk</span> <span className="font-bold text-red-600 ml-1">{stats.highRisk}</span></div>
          <div className="px-3 py-1.5 bg-teal-50 rounded-lg"><span className="text-teal-600">Avg Rating</span> <span className="font-bold text-teal-700 ml-1">{stats.avgPerf}</span></div>
        </div>
      </div>

      {/* Filters */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl mb-5 animate-fade-up">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9DA1A9]" />
              <Input data-testid="employee-search" placeholder="Search by ID, role, or department..." value={search} onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-10 bg-white border-[#E5E5E0] rounded-lg text-sm" />
            </div>
            <Select value={dept} onValueChange={setDept}>
              <SelectTrigger className="w-[170px] h-10 bg-white border-[#E5E5E0] rounded-lg text-sm" data-testid="filter-department"><SelectValue placeholder="Department" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All Departments</SelectItem>{filters?.departments?.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger className="w-[170px] h-10 bg-white border-[#E5E5E0] rounded-lg text-sm" data-testid="filter-role"><SelectValue placeholder="Job Role" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All Roles</SelectItem>{filters?.job_roles?.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={risk} onValueChange={setRisk}>
              <SelectTrigger className="w-[150px] h-10 bg-white border-[#E5E5E0] rounded-lg text-sm" data-testid="filter-risk"><SelectValue placeholder="Risk Level" /></SelectTrigger>
              <SelectContent><SelectItem value="all">All Risks</SelectItem><SelectItem value="Low">Low</SelectItem><SelectItem value="Medium">Medium</SelectItem><SelectItem value="High">High</SelectItem></SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '80ms' }}>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-48"><div className="w-6 h-6 border-[2.5px] border-teal-600 border-t-transparent rounded-full animate-spin" /></div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-[#FAFAF8]">
                    <TableHead className="text-[10px] uppercase text-[#9DA1A9] font-semibold tracking-wider">ID</TableHead>
                    <TableHead className="text-[10px] uppercase text-[#9DA1A9] font-semibold tracking-wider">Role</TableHead>
                    <TableHead className="text-[10px] uppercase text-[#9DA1A9] font-semibold tracking-wider">Department</TableHead>
                    <TableHead className="text-[10px] uppercase text-[#9DA1A9] font-semibold tracking-wider">Level</TableHead>
                    <TableHead className="text-[10px] uppercase text-[#9DA1A9] font-semibold tracking-wider">Income</TableHead>
                    <TableHead className="text-[10px] uppercase text-[#9DA1A9] font-semibold tracking-wider">Tenure</TableHead>
                    <TableHead className="text-[10px] uppercase text-[#9DA1A9] font-semibold tracking-wider">Rating</TableHead>
                    <TableHead className="text-[10px] uppercase text-[#9DA1A9] font-semibold tracking-wider">Overtime</TableHead>
                    <TableHead className="text-[10px] uppercase text-[#9DA1A9] font-semibold tracking-wider">Risk</TableHead>
                    <TableHead className="w-6"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.slice(0, 100).map((emp) => (
                    <TableRow key={emp.employee_number} data-testid={`employee-row-${emp.employee_number}`}
                      className="cursor-pointer hover:bg-teal-50/40 transition-colors duration-150"
                      onClick={() => navigate(`/employee/${emp.employee_number}`)}>
                      <TableCell className="text-[13px] font-semibold text-[#1A1D23]">#{emp.employee_number}</TableCell>
                      <TableCell className="text-[13px] text-[#5A5D65]">{emp.job_role}</TableCell>
                      <TableCell className="text-[13px] text-[#5A5D65]">{emp.department}</TableCell>
                      <TableCell><Badge variant="outline" className="text-[11px] bg-[#F5F5F0] border-[#E5E5E0] text-[#5A5D65]">L{emp.job_level}</Badge></TableCell>
                      <TableCell className="text-[13px] font-medium text-[#1A1D23]">${emp.monthly_income.toLocaleString()}</TableCell>
                      <TableCell className="text-[13px] text-[#5A5D65]">{emp.years_at_company}y</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <div className="flex gap-0.5">{[1,2,3,4].map(i => <div key={i} className={`w-1.5 h-5 rounded-sm ${i <= emp.performance_rating ? 'bg-teal-500' : 'bg-[#E5E5E0]'}`} />)}</div>
                          <span className="text-[11px] text-[#9DA1A9] ml-0.5">{emp.performance_rating}/4</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`text-[11px] font-medium ${emp.overtime === 'Yes' ? 'text-amber-600' : 'text-[#9DA1A9]'}`}>{emp.overtime}</span>
                      </TableCell>
                      <TableCell><RiskBadge level={emp.risk_level} /></TableCell>
                      <TableCell><ChevronRight className="w-4 h-4 text-[#C4C9D2]" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {employees.length > 100 && <div className="p-3 text-center text-[11px] text-[#9DA1A9] border-t border-[#ECECEA]">Showing 100 of {employees.length} employees. Use filters to narrow results.</div>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
