import { useState, useEffect } from 'react';
import { mlAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Brain, Target, Crosshair, Repeat, BarChart3, TrendingUp } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, AreaChart, Area
} from 'recharts';

function MetricGauge({ label, value, icon: Icon, description, color = 'blue' }) {
  const pct = Math.round(value * 100);
  const colorMap = { blue: 'text-blue-900 bg-blue-50', green: 'text-emerald-700 bg-emerald-50', amber: 'text-amber-600 bg-amber-50' };
  return (
    <div className="text-center">
      <div className="relative inline-flex items-center justify-center w-24 h-24 mb-3">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
          <circle cx="48" cy="48" r="40" fill="none" stroke="#E2E8F0" strokeWidth="6" />
          <circle cx="48" cy="48" r="40" fill="none" stroke="#1E3A8A" strokeWidth="6"
            strokeDasharray={`${pct * 2.51} ${251 - pct * 2.51}`} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>{pct}%</span>
        </div>
      </div>
      <div className="flex items-center justify-center gap-1.5 mb-1">
        <Icon className="w-3.5 h-3.5 text-slate-500" strokeWidth={1.5} />
        <p className="text-sm font-semibold text-slate-800">{label}</p>
      </div>
      <p className="text-xs text-slate-500">{description}</p>
    </div>
  );
}

function ConfusionMatrix({ matrix, title }) {
  if (!matrix) return null;
  const labels = ['Stayed', 'Left'];
  return (
    <div>
      <h4 className="text-xs font-semibold text-slate-700 mb-3 uppercase tracking-wide">{title}</h4>
      <div className="inline-grid grid-cols-3 gap-0 text-center">
        <div />
        <div className="text-xs font-medium text-slate-500 pb-2">Predicted Stay</div>
        <div className="text-xs font-medium text-slate-500 pb-2">Predicted Leave</div>
        {matrix.map((row, i) => (
          <>
            <div key={`label-${i}`} className="text-xs font-medium text-slate-500 pr-3 flex items-center justify-end">
              Actual {labels[i]}
            </div>
            {row.map((val, j) => (
              <div key={`${i}-${j}`} className={`w-16 h-12 flex items-center justify-center text-sm font-bold rounded-md mx-0.5 my-0.5 ${
                i === j ? 'bg-blue-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}>
                {val}
              </div>
            ))}
          </>
        ))}
      </div>
    </div>
  );
}

export default function MLInsightsPage() {
  const [data, setData] = useState(null);
  const [activeModel, setActiveModel] = useState('gradient_boosting');

  useEffect(() => {
    mlAPI.insights().then(r => setData(r.data));
  }, []);

  if (!data) return <div className="flex items-center justify-center h-96"><div className="w-8 h-8 border-2 border-blue-900 border-t-transparent rounded-full animate-spin" /></div>;

  const modelNames = {
    gradient_boosting: 'Gradient Boosting',
    random_forest: 'Random Forest',
    logistic_regression: 'Logistic Regression'
  };

  const modelDescriptions = {
    gradient_boosting: 'Our primary model. Learns from patterns in employee data step-by-step, getting more accurate with each iteration. Best for capturing complex relationships.',
    random_forest: 'Combines many decision trees to make predictions. Great at handling diverse data types and reducing overfitting.',
    logistic_regression: 'A straightforward statistical model. Provides clear, interpretable results showing which factors increase attrition risk.'
  };

  const metrics = data.metrics[activeModel];
  const featureImp = data.feature_importance[activeModel] || data.feature_importance['gradient_boosting'] || [];
  const cm = data.confusion_matrices[activeModel];
  const roc = data.roc_data[activeModel];

  const rocChartData = roc ? roc.fpr.map((f, i) => ({ fpr: f, tpr: roc.tpr[i] })) : [];

  const allModelsComparison = Object.entries(data.metrics).map(([key, m]) => ({
    model: modelNames[key] || key,
    Accuracy: +(m.accuracy * 100).toFixed(1),
    Precision: +(m.precision * 100).toFixed(1),
    Recall: +(m.recall * 100).toFixed(1),
    F1: +(m.f1_score * 100).toFixed(1)
  }));

  return (
    <div data-testid="ml-insights-page">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900" style={{ fontFamily: 'Manrope' }}>Model Insights</h1>
        <p className="text-sm text-slate-500 mt-1">How our prediction models perform and what drives their decisions</p>
      </div>

      {/* Model Selector Tabs */}
      <Tabs value={activeModel} onValueChange={setActiveModel} className="mb-6">
        <TabsList className="bg-white border border-slate-200 p-1 h-auto">
          {Object.entries(modelNames).map(([key, name]) => (
            <TabsTrigger key={key} value={key} data-testid={`model-tab-${key}`}
              className="text-xs font-medium px-4 py-2 data-[state=active]:bg-blue-900 data-[state=active]:text-white rounded-md">
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Model Description */}
      <Card className="bg-white border border-slate-200 mb-6 animate-fade-up">
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
              <Brain className="w-4.5 h-4.5 text-blue-900" strokeWidth={1.5} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>{modelNames[activeModel]}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{modelDescriptions[activeModel]}</p>
              {metrics.cv_mean && (
                <p className="text-xs text-slate-400 mt-2">Cross-validation score: {(metrics.cv_mean * 100).toFixed(1)}% (±{(metrics.cv_std * 100).toFixed(1)}%)</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metrics Gauges */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '50ms' }}>
          <CardContent className="p-5 flex justify-center">
            <MetricGauge icon={Target} label="Accuracy" value={metrics.accuracy} description="Overall correctness" />
          </CardContent>
        </Card>
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '100ms' }}>
          <CardContent className="p-5 flex justify-center">
            <MetricGauge icon={Crosshair} label="Precision" value={metrics.precision} description="When it predicts 'leaving', how often correct" />
          </CardContent>
        </Card>
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '150ms' }}>
          <CardContent className="p-5 flex justify-center">
            <MetricGauge icon={Repeat} label="Recall" value={metrics.recall} description="Of those who left, how many caught" />
          </CardContent>
        </Card>
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '200ms' }}>
          <CardContent className="p-5 flex justify-center">
            <MetricGauge icon={BarChart3} label="F1 Score" value={metrics.f1_score} description="Balance of precision & recall" />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Feature Importance */}
        <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '250ms' }}>
          <CardContent className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>What Matters Most</h3>
            <p className="text-xs text-slate-500 mb-4">Top factors the model uses to predict attrition</p>
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={featureImp.slice(0, 10)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="feature" type="category" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} width={160} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} formatter={(v) => v.toFixed(4)} />
                <Bar dataKey="importance" fill="#1E3A8A" radius={[0, 4, 4, 0]} barSize={16} name="Importance" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* ROC Curve + Confusion Matrix */}
        <div className="space-y-6">
          {roc && (
            <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '300ms' }}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800" style={{ fontFamily: 'Manrope' }}>ROC Curve</h3>
                    <p className="text-xs text-slate-500">Model's ability to distinguish between classes</p>
                  </div>
                  <Badge className="bg-blue-50 text-blue-900 border-blue-200 text-xs">AUC: {roc.auc.toFixed(3)}</Badge>
                </div>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={rocChartData}>
                    <defs>
                      <linearGradient id="rocGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1E3A8A" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#1E3A8A" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis dataKey="fpr" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -5, fontSize: 10, fill: '#94A3B8' }} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fontSize: 10, fill: '#94A3B8' }} />
                    <Line type="monotone" dataKey="tpr" stroke="#E2E8F0" strokeDasharray="5 5" dot={false} />
                    <Area type="monotone" dataKey="tpr" stroke="#1E3A8A" fill="url(#rocGrad)" strokeWidth={2} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '350ms' }}>
            <CardContent className="p-5">
              <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Prediction Results</h3>
              <p className="text-xs text-slate-500 mb-4">How the model classifies employees</p>
              <div className="flex justify-center">
                <ConfusionMatrix matrix={cm} title="" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Model Comparison */}
      <Card className="bg-white border border-slate-200 animate-fade-up" style={{ animationDelay: '400ms' }}>
        <CardContent className="p-5">
          <h3 className="text-sm font-semibold text-slate-800 mb-1" style={{ fontFamily: 'Manrope' }}>Model Comparison</h3>
          <p className="text-xs text-slate-500 mb-4">Side-by-side performance of all three models</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={allModelsComparison}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="model" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" domain={[0, 100]} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E2E8F0' }} formatter={(v) => `${v}%`} />
              <Bar dataKey="Accuracy" fill="#1E3A8A" radius={[4, 4, 0, 0]} barSize={18} />
              <Bar dataKey="Precision" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={18} />
              <Bar dataKey="Recall" fill="#60A5FA" radius={[4, 4, 0, 0]} barSize={18} />
              <Bar dataKey="F1" fill="#93C5FD" radius={[4, 4, 0, 0]} barSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
