import { useState, useEffect } from 'react';
import { employeeAPI } from '../../lib/api';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Search, ChevronRight, AlertTriangle, Shield, ShieldAlert } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';

function RiskBadge({ level }) {
  if (!level) return null;
  const config = {
    Low: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: Shield },
    Medium: { cls: 'bg-amber-50 text-amber-700 border-amber-200', icon: AlertTriangle },
    High: { cls: 'bg-red-50 text-red-700 border-red-200', icon: ShieldAlert },
  };
  const c = config[level] || config.Low;
  return (
    <Badge variant="outline" className={`${c.cls} text-xs font-medium px-2 py-0.5 gap-1`}>
      <c.icon className="w-3 h-3" />
      {level}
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

  useEffect(() => {
    employeeAPI.filters().then(r => setFilters(r.data));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (search) params.search = search;
    if (dept && dept !== 'all') params.department = dept;
    if (role && role !== 'all') params.job_role = role;
    if (risk && risk !== 'all') params.risk_level = risk;

    const timer = setTimeout(() => {
      employeeAPI.list(params).then(r => { setEmployees(r.data); setLoading(false); });
    }, 300);
    return () => clearTimeout(timer);
  }, [search, dept, role, risk]);

  return (
    <div data-testid="directory-page">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900" style={{ fontFamily: 'Manrope' }}>Employee Directory</h1>
        <p className="text-sm text-slate-500 mt-1">Browse and search across all {employees.length} team members</p>
      </div>

      {/* Filters */}
      <Card className="bg-white border border-slate-200 mb-6 animate-fade-up">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                data-testid="employee-search"
                placeholder="Search by ID, role, or department..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-10 bg-white border-slate-200"
              />
            </div>
            <Select value={dept} onValueChange={setDept}>
              <SelectTrigger className="w-[180px] h-10 bg-white border-slate-200" data-testid="filter-department">
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {filters?.departments?.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger className="w-[180px] h-10 bg-white border-slate-200" data-testid="filter-role">
                <SelectValue placeholder="Job Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {filters?.job_roles?.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={risk} onValueChange={setRisk}>
              <SelectTrigger className="w-[160px] h-10 bg-white border-slate-200" data-testid="filter-risk">
                <SelectValue placeholder="Risk Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Risk Levels</SelectItem>
                <SelectItem value="Low">Low Risk</SelectItem>
                <SelectItem value="Medium">Medium Risk</SelectItem>
                <SelectItem value="High">High Risk</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '100ms' }}>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <div className="w-6 h-6 border-2 border-blue-900 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/50">
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">ID</TableHead>
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">Role</TableHead>
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">Department</TableHead>
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">Level</TableHead>
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">Income</TableHead>
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">Tenure</TableHead>
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">Performance</TableHead>
                    <TableHead className="text-xs uppercase text-slate-500 font-semibold">Risk</TableHead>
                    <TableHead className="w-8"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.slice(0, 100).map((emp) => (
                    <TableRow
                      key={emp.employee_number}
                      data-testid={`employee-row-${emp.employee_number}`}
                      className="cursor-pointer hover:bg-slate-50 transition-colors"
                      onClick={() => navigate(`/employee/${emp.employee_number}`)}
                    >
                      <TableCell className="text-sm font-medium text-slate-800">#{emp.employee_number}</TableCell>
                      <TableCell className="text-sm text-slate-600">{emp.job_role}</TableCell>
                      <TableCell className="text-sm text-slate-600">{emp.department}</TableCell>
                      <TableCell className="text-sm text-slate-600">L{emp.job_level}</TableCell>
                      <TableCell className="text-sm text-slate-700 font-medium">${emp.monthly_income.toLocaleString()}</TableCell>
                      <TableCell className="text-sm text-slate-600">{emp.years_at_company}y</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <div className={`w-2 h-2 rounded-full ${emp.performance_rating >= 4 ? 'bg-emerald-500' : emp.performance_rating >= 3 ? 'bg-blue-500' : 'bg-amber-500'}`} />
                          <span className="text-sm text-slate-700">{emp.performance_rating}/4</span>
                        </div>
                      </TableCell>
                      <TableCell><RiskBadge level={emp.risk_level} /></TableCell>
                      <TableCell><ChevronRight className="w-4 h-4 text-slate-400" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {employees.length > 100 && (
                <div className="p-3 text-center text-xs text-slate-500 border-t border-slate-100">
                  Showing 100 of {employees.length} employees. Use filters to narrow results.
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
