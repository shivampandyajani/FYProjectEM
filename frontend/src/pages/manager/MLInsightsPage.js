import { useState, useEffect } from 'react';
import { mlAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Brain, Target, Crosshair, Repeat, BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

const C = { teal: '#0D9373', violet: '#7C3AED', orange: '#E8864A', blue: '#3B82F6', muted: '#C4C9D2' };
const tipStyle = { fontSize: 11, borderRadius: 10, border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)' };

function MetricGauge({ label, value, icon: Icon, description, color }) {
  const pct = Math.round(value * 100);
  return (
    <div className="text-center">
      <div className="relative inline-flex items-center justify-center w-[88px] h-[88px] mb-3">
        <svg className="w-[88px] h-[88px] -rotate-90" viewBox="0 0 88 88">
          <circle cx="44" cy="44" r="36" fill="none" stroke="#ECECEA" strokeWidth="5" />
          <circle cx="44" cy="44" r="36" fill="none" stroke={color} strokeWidth="5"
            strokeDasharray={`${pct * 2.26} ${226 - pct * 2.26}`} strokeLinecap="round" />
        </svg>
        <span className="absolute text-[17px] font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{pct}%</span>
      </div>
      <div className="flex items-center justify-center gap-1.5 mb-0.5">
        <Icon className="w-3.5 h-3.5" style={{ color }} strokeWidth={1.75} />
        <p className="text-[13px] font-semibold text-[#1A1D23]">{label}</p>
      </div>
      <p className="text-[11px] text-[#9DA1A9] leading-tight max-w-[140px] mx-auto">{description}</p>
    </div>
  );
}

function ConfusionMatrix({ matrix }) {
  if (!matrix) return null;
  const labels = ['Stayed', 'Left'];
  return (
    <div className="inline-grid grid-cols-3 gap-0 text-center">
      <div />
      <div className="text-[10px] font-semibold text-[#9DA1A9] pb-1.5">Pred. Stay</div>
      <div className="text-[10px] font-semibold text-[#9DA1A9] pb-1.5">Pred. Leave</div>
      {matrix.map((row, i) => (
        <div key={i} className="contents">
          <div className="text-[10px] font-semibold text-[#9DA1A9] pr-2 flex items-center justify-end">Act. {labels[i]}</div>
          {row.map((val, j) => (
            <div key={j} className={`w-14 h-11 flex items-center justify-center text-[13px] font-bold rounded-lg mx-0.5 my-0.5 ${
              i === j ? 'bg-teal-600 text-white' : 'bg-[#F5F5F0] text-[#5A5D65]'
            }`}>{val}</div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function MLInsightsPage() {
  const [data, setData] = useState(null);
  const [activeModel, setActiveModel] = useState('gradient_boosting');

  useEffect(() => { mlAPI.insights().then(r => setData(r.data)); }, []);

  if (!data) return <div className="flex items-center justify-center h-[60vh]"><div className="w-7 h-7 border-[2.5px] border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;

  const modelNames = { gradient_boosting: 'Gradient Boosting', random_forest: 'Random Forest', logistic_regression: 'Logistic Regression' };
  const modelDesc = {
    gradient_boosting: 'Our primary model. It learns from employee data in steps, building stronger predictions with each iteration. Best at capturing complex patterns that other models miss.',
    random_forest: 'Combines hundreds of decision trees to make predictions. Great at handling varied data types while resisting overfitting and noise.',
    logistic_regression: 'A transparent statistical model offering the clearest interpretability. Shows exactly which factors push attrition risk up or down.'
  };

  const metrics = data.metrics[activeModel];
  const featureImp = data.feature_importance[activeModel] || data.feature_importance['gradient_boosting'] || [];
  const cm = data.confusion_matrices[activeModel];
  const roc = data.roc_data[activeModel];
  const rocData = roc ? roc.fpr.map((f, i) => ({ fpr: f, tpr: roc.tpr[i] })) : [];

  const comparison = Object.entries(data.metrics).map(([key, m]) => ({
    model: modelNames[key],
    Accuracy: +(m.accuracy * 100).toFixed(1),
    Precision: +(m.precision * 100).toFixed(1),
    Recall: +(m.recall * 100).toFixed(1),
    F1: +(m.f1_score * 100).toFixed(1)
  }));

  return (
    <div data-testid="ml-insights-page">
      <div className="mb-7">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>Model Insights</h1>
        <p className="text-sm text-[#9DA1A9] mt-1">Understand how our ML models predict attrition and what drives their decisions</p>
      </div>

      {/* Model Tabs */}
      <Tabs value={activeModel} onValueChange={setActiveModel} className="mb-6">
        <TabsList className="bg-white/60 border border-[#E5E5E0] p-1 h-auto rounded-xl">
          {Object.entries(modelNames).map(([key, name]) => (
            <TabsTrigger key={key} value={key} data-testid={`model-tab-${key}`}
              className="text-xs font-semibold px-4 py-2.5 data-[state=active]:bg-[#1A1D23] data-[state=active]:text-white rounded-lg transition-all">
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Model Description */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl mb-6 animate-fade-up">
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center shrink-0">
              <Brain className="w-4 h-4 text-white" strokeWidth={1.75} />
            </div>
            <div>
              <h3 className="text-[14px] font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{modelNames[activeModel]}</h3>
              <p className="text-[13px] text-[#7A7D85] leading-relaxed mt-0.5">{modelDesc[activeModel]}</p>
              {metrics.cv_mean && <p className="text-[11px] text-[#C4C9D2] mt-1.5">Cross-validation F1: {(metrics.cv_mean * 100).toFixed(1)}% (±{(metrics.cv_std * 100).toFixed(1)}%)</p>}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metric Gauges */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '50ms' }}>
          <CardContent className="p-5 flex justify-center"><MetricGauge icon={Target} label="Accuracy" value={metrics.accuracy} description="Overall prediction correctness" color={C.teal} /></CardContent>
        </Card>
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '100ms' }}>
          <CardContent className="p-5 flex justify-center"><MetricGauge icon={Crosshair} label="Precision" value={metrics.precision} description="When flagged, how often correct" color={C.violet} /></CardContent>
        </Card>
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '150ms' }}>
          <CardContent className="p-5 flex justify-center"><MetricGauge icon={Repeat} label="Recall" value={metrics.recall} description="Of those who left, how many caught" color={C.orange} /></CardContent>
        </Card>
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '200ms' }}>
          <CardContent className="p-5 flex justify-center"><MetricGauge icon={BarChart3} label="F1 Score" value={metrics.f1_score} description="Balance between precision & recall" color={C.blue} /></CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* Feature Importance */}
        <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '250ms' }}>
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">What Drives Predictions</p>
            <p className="text-[11px] text-[#9DA1A9] mb-4">Top factors the model weighs most heavily</p>
            <ResponsiveContainer width="100%" height={380}>
              <BarChart data={featureImp.slice(0, 10)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="feature" type="category" tick={{ fontSize: 10, fill: '#7A7D85' }} axisLine={false} tickLine={false} width={155} />
                <Tooltip contentStyle={tipStyle} formatter={(v) => v.toFixed(4)} />
                <Bar dataKey="importance" fill={C.teal} radius={[0, 6, 6, 0]} barSize={14} name="Importance" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {/* ROC */}
          {roc && (
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '300ms' }}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide">ROC Curve</p>
                    <p className="text-[11px] text-[#9DA1A9]">Ability to distinguish leavers from stayers</p>
                  </div>
                  <Badge className="bg-teal-50 text-teal-700 border-teal-200/50 text-[11px]">AUC: {roc.auc.toFixed(3)}</Badge>
                </div>
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={rocData}>
                    <defs>
                      <linearGradient id="rocG" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={C.teal} stopOpacity={0.2} />
                        <stop offset="95%" stopColor={C.teal} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" />
                    <XAxis dataKey="fpr" tick={{ fontSize: 9, fill: '#C4C9D2' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: '#C4C9D2' }} axisLine={false} tickLine={false} />
                    <Area type="monotone" dataKey="tpr" stroke={C.teal} fill="url(#rocG)" strokeWidth={2.5} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Confusion Matrix */}
          <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '350ms' }}>
            <CardContent className="p-5">
              <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Prediction Breakdown</p>
              <p className="text-[11px] text-[#9DA1A9] mb-4">Confusion matrix: correct vs incorrect classifications</p>
              <div className="flex justify-center"><ConfusionMatrix matrix={cm} /></div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Model Comparison */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up" style={{ animationDelay: '400ms' }}>
        <CardContent className="p-5">
          <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Model Comparison</p>
          <p className="text-[11px] text-[#9DA1A9] mb-4">Side-by-side performance metrics of all three models</p>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={comparison}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
              <XAxis dataKey="model" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} unit="%" domain={[0, 100]} />
              <Tooltip contentStyle={tipStyle} formatter={(v) => `${v}%`} />
              <Bar dataKey="Accuracy" fill={C.teal} radius={[4, 4, 0, 0]} barSize={16} />
              <Bar dataKey="Precision" fill={C.violet} radius={[4, 4, 0, 0]} barSize={16} />
              <Bar dataKey="Recall" fill={C.orange} radius={[4, 4, 0, 0]} barSize={16} />
              <Bar dataKey="F1" fill={C.blue} radius={[4, 4, 0, 0]} barSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
