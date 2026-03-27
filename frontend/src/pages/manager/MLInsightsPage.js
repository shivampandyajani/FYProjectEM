import { useState, useEffect } from 'react';
import { mlAPI } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Brain, Target, Crosshair, Repeat, BarChart3, Activity, Layers, Info, TrendingUp, Gauge, Database, GitBranch, Zap, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, LineChart, Line, ScatterChart, Scatter, Legend, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';

const C = { teal: '#0D9373', violet: '#7C3AED', orange: '#E8864A', blue: '#3B82F6', muted: '#C4C9D2', red: '#EF4444', green: '#22C55E' };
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

function ConfusionMatrix({ matrix, perClass }) {
  if (!matrix) return null;
  const labels = ['Stayed', 'Left'];
  const total = matrix.flat().reduce((a, b) => a + b, 0);
  return (
    <div>
      <div className="inline-grid grid-cols-3 gap-0 text-center">
        <div />
        <div className="text-[10px] font-semibold text-[#9DA1A9] pb-1.5">Pred. Stay</div>
        <div className="text-[10px] font-semibold text-[#9DA1A9] pb-1.5">Pred. Leave</div>
        {matrix.map((row, i) => (
          <div key={i} className="contents">
            <div className="text-[10px] font-semibold text-[#9DA1A9] pr-2 flex items-center justify-end">Act. {labels[i]}</div>
            {row.map((val, j) => (
              <div key={j} className={`w-16 h-12 flex flex-col items-center justify-center text-[13px] font-bold rounded-lg mx-0.5 my-0.5 ${
                i === j ? 'bg-teal-600 text-white' : 'bg-red-50 text-red-500'
              }`}>
                {val}
                <span className="text-[8px] font-normal opacity-75">{total > 0 ? Math.round(val/total*100) : 0}%</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      {perClass && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {['stayed', 'left'].map(cls => (
            <div key={cls} className="bg-[#F5F5F0] rounded-lg p-2 text-center">
              <p className="text-[10px] font-semibold text-[#7A7D85] uppercase">{cls === 'stayed' ? 'Stayed' : 'Left'}</p>
              <div className="flex justify-center gap-2 mt-1">
                <span className="text-[10px] text-[#9DA1A9]">P: <strong className="text-[#1A1D23]">{(perClass[cls]?.precision * 100).toFixed(0)}%</strong></span>
                <span className="text-[10px] text-[#9DA1A9]">R: <strong className="text-[#1A1D23]">{(perClass[cls]?.recall * 100).toFixed(0)}%</strong></span>
                <span className="text-[10px] text-[#9DA1A9]">F1: <strong className="text-[#1A1D23]">{(perClass[cls]?.f1 * 100).toFixed(0)}%</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, color = '#0D9373' }) {
  return (
    <div className="flex items-center gap-3 p-3 bg-[#F5F5F0]/50 rounded-xl">
      <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${color}15` }}>
        <Icon className="w-4 h-4" style={{ color }} strokeWidth={1.75} />
      </div>
      <div>
        <p className="text-[11px] text-[#9DA1A9]">{label}</p>
        <p className="text-[14px] font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{value}</p>
        {sub && <p className="text-[10px] text-[#C4C9D2]">{sub}</p>}
      </div>
    </div>
  );
}

export default function MLInsightsPage() {
  const [data, setData] = useState(null);
  const [activeModel, setActiveModel] = useState('gradient_boosting');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => { mlAPI.insights().then(r => setData(r.data)); }, []);

  if (!data) return <div className="flex items-center justify-center h-[60vh]"><div className="w-7 h-7 border-[2.5px] border-teal-600 border-t-transparent rounded-full animate-spin" /></div>;

  const modelNames = { gradient_boosting: 'Gradient Boosting', random_forest: 'Random Forest', logistic_regression: 'Logistic Regression' };
  const modelDesc = {
    gradient_boosting: 'Our primary model using XGBoost. It learns from employee data in steps, building stronger predictions with each iteration. Best at capturing complex non-linear patterns.',
    random_forest: 'Combines hundreds of decision trees to make predictions. Great at handling varied data types while resisting overfitting and noise in the data.',
    logistic_regression: 'A transparent statistical model offering the clearest interpretability. Shows exactly which factors push attrition risk up or down with precise coefficients.'
  };
  const modelStrengths = {
    gradient_boosting: ['Best at complex patterns', 'Handles feature interactions', 'High accuracy on non-linear data'],
    random_forest: ['Resistant to overfitting', 'Handles missing values well', 'Good with high-dimensional data'],
    logistic_regression: ['Most interpretable model', 'Fast inference time', 'Works well with linear relationships']
  };

  const metrics = data.metrics[activeModel];
  const featureImp = data.feature_importance[activeModel] || [];
  const cm = data.confusion_matrices[activeModel];
  const roc = data.roc_data[activeModel];
  const rocData = roc ? roc.fpr.map((f, i) => ({ fpr: f, tpr: roc.tpr[i] })) : [];
  const pr = data.pr_curves?.[activeModel];
  const prData = pr ? pr.recall.map((r, i) => ({ recall: r, precision: pr.precision[i] })) : [];
  const predDist = data.prediction_distributions?.[activeModel];
  const distData = predDist ? predDist.bins.map((b, i) => ({ bin: b.toFixed(2), stayed: predDist.stayed[i], left: predDist.left[i] })) : [];
  const calibration = data.calibration_data?.[activeModel];
  const calData = calibration ? calibration.prob_pred.map((p, i) => ({ predicted: p, actual: calibration.prob_true[i] })) : [];
  const threshAnalysis = data.threshold_analysis?.[activeModel] || [];
  const cvFolds = data.cv_fold_metrics?.[activeModel] || [];
  const perClass = data.per_class_metrics?.[activeModel];
  const featureCorr = data.feature_correlations?.mutual_information || [];
  const meta = data.training_meta || {};

  const comparison = Object.entries(data.metrics).map(([key, m]) => ({
    model: modelNames[key],
    Accuracy: +(m.accuracy * 100).toFixed(1),
    Precision: +(m.precision * 100).toFixed(1),
    Recall: +(m.recall * 100).toFixed(1),
    F1: +(m.f1_score * 100).toFixed(1)
  }));

  // Determine best model
  const bestModel = Object.entries(data.metrics).reduce((best, [key, m]) => {
    return m.f1_score > (best.f1 || 0) ? { name: modelNames[key], key, f1: m.f1_score, acc: m.accuracy } : best;
  }, {});

  const cvRadarData = cvFolds.map(f => ({
    fold: `Fold ${f.fold}`,
    Accuracy: +(f.accuracy * 100).toFixed(1),
    Precision: +(f.precision * 100).toFixed(1),
    Recall: +(f.recall * 100).toFixed(1),
    F1: +(f.f1 * 100).toFixed(1),
    AUC: +(f.auc * 100).toFixed(1),
  }));

  const subTabs = [
    { key: 'overview', label: 'Performance Overview', icon: Activity },
    { key: 'features', label: 'Feature Analysis', icon: Layers },
    { key: 'diagnostics', label: 'Model Diagnostics', icon: Gauge },
    { key: 'training', label: 'Training Details', icon: Database },
  ];

  return (
    <div data-testid="ml-insights-page">
      <div className="mb-7">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>Model Insights</h1>
        <p className="text-sm text-[#9DA1A9] mt-1">Understand how our ML models predict attrition and what drives their decisions</p>
      </div>

      {/* Model Tabs */}
      <Tabs value={activeModel} onValueChange={setActiveModel} className="mb-4">
        <TabsList className="bg-white/60 border border-[#E5E5E0] p-1 h-auto rounded-xl">
          {Object.entries(modelNames).map(([key, name]) => (
            <TabsTrigger key={key} value={key} data-testid={`model-tab-${key}`}
              className="text-xs font-semibold px-4 py-2.5 data-[state=active]:bg-[#1A1D23] data-[state=active]:text-white rounded-lg transition-all">
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Sub Navigation */}
      <div className="flex gap-1 mb-6 bg-white/40 border border-[#E5E5E0]/50 p-1 rounded-xl overflow-x-auto">
        {subTabs.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium transition-all whitespace-nowrap ${
              activeTab === tab.key ? 'bg-teal-50 text-teal-700 shadow-sm' : 'text-[#7A7D85] hover:bg-[#F5F5F0]'
            }`}>
            <tab.icon className="w-3.5 h-3.5" strokeWidth={1.75} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Model Description Card */}
      <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl mb-6 animate-fade-up">
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center shrink-0">
              <Brain className="w-4 h-4 text-white" strokeWidth={1.75} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <h3 className="text-[14px] font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>{modelNames[activeModel]}</h3>
                {bestModel.key === activeModel && <Badge className="bg-amber-50 text-amber-700 border-amber-200/50 text-[10px] border">Best F1</Badge>}
              </div>
              <p className="text-[13px] text-[#7A7D85] leading-relaxed mt-0.5">{modelDesc[activeModel]}</p>
              <div className="flex flex-wrap gap-2 mt-2">
                {modelStrengths[activeModel]?.map((s, i) => (
                  <span key={i} className="inline-flex items-center gap-1 text-[10px] text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" />{s}
                  </span>
                ))}
              </div>
              {metrics.cv_f1_mean && (
                <p className="text-[11px] text-[#C4C9D2] mt-2">
                  Cross-validation F1: {(metrics.cv_f1_mean * 100).toFixed(1)}% ({'\u00B1'}{(metrics.cv_f1_std * 100).toFixed(1)}%) | Threshold: {metrics.threshold}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ========== PERFORMANCE OVERVIEW TAB ========== */}
      {activeTab === 'overview' && (
        <>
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

          {/* Additional Metrics Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <StatCard icon={Gauge} label="G-Mean" value={`${(metrics.g_mean * 100).toFixed(1)}%`} sub="Geometric mean of P & R" color={C.violet} />
            <StatCard icon={Activity} label="Log Loss" value={metrics.log_loss?.toFixed(4)} sub="Lower is better" color={C.orange} />
            <StatCard icon={Target} label="Brier Score" value={metrics.brier_score?.toFixed(4)} sub="Calibration quality" color={C.blue} />
            <StatCard icon={GitBranch} label="AUC-ROC" value={roc?.auc?.toFixed(3)} sub="Discrimination ability" color={C.teal} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            {/* ROC Curve */}
            {roc && (
              <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide">ROC Curve</p>
                      <p className="text-[11px] text-[#9DA1A9]">Ability to distinguish leavers from stayers</p>
                    </div>
                    <Badge className="bg-teal-50 text-teal-700 border-teal-200/50 text-[11px]">AUC: {roc.auc.toFixed(3)}</Badge>
                  </div>
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={rocData}>
                      <defs>
                        <linearGradient id="rocG" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={C.teal} stopOpacity={0.2} />
                          <stop offset="95%" stopColor={C.teal} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" />
                      <XAxis dataKey="fpr" tick={{ fontSize: 9, fill: '#C4C9D2' }} axisLine={false} tickLine={false} label={{ value: 'False Positive Rate', position: 'insideBottom', offset: -5, fontSize: 9, fill: '#9DA1A9' }} />
                      <YAxis tick={{ fontSize: 9, fill: '#C4C9D2' }} axisLine={false} tickLine={false} label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', fontSize: 9, fill: '#9DA1A9' }} />
                      <Area type="monotone" dataKey="tpr" stroke={C.teal} fill="url(#rocG)" strokeWidth={2.5} dot={false} />
                      <Line type="monotone" data={[{fpr: 0, tpr: 0}, {fpr: 1, tpr: 1}]} dataKey="tpr" stroke="#C4C9D2" strokeWidth={1} strokeDasharray="5 5" dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* PR Curve */}
            {pr && (
              <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide">Precision-Recall Curve</p>
                      <p className="text-[11px] text-[#9DA1A9]">Tradeoff between precision and recall</p>
                    </div>
                    <Badge className="bg-violet-50 text-violet-700 border-violet-200/50 text-[11px]">PR-AUC: {pr.auc?.toFixed(3)}</Badge>
                  </div>
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={prData}>
                      <defs>
                        <linearGradient id="prG" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={C.violet} stopOpacity={0.2} />
                          <stop offset="95%" stopColor={C.violet} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" />
                      <XAxis dataKey="recall" tick={{ fontSize: 9, fill: '#C4C9D2' }} axisLine={false} tickLine={false} label={{ value: 'Recall', position: 'insideBottom', offset: -5, fontSize: 9, fill: '#9DA1A9' }} />
                      <YAxis tick={{ fontSize: 9, fill: '#C4C9D2' }} axisLine={false} tickLine={false} label={{ value: 'Precision', angle: -90, position: 'insideLeft', fontSize: 9, fill: '#9DA1A9' }} />
                      <Tooltip contentStyle={tipStyle} />
                      <Area type="monotone" dataKey="precision" stroke={C.violet} fill="url(#prG)" strokeWidth={2.5} dot={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Confusion Matrix + Model Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
              <CardContent className="p-5">
                <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Prediction Breakdown</p>
                <p className="text-[11px] text-[#9DA1A9] mb-4">Confusion matrix with per-class metrics</p>
                <div className="flex justify-center"><ConfusionMatrix matrix={cm} perClass={perClass} /></div>
              </CardContent>
            </Card>

            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
              <CardContent className="p-5">
                <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Model Comparison</p>
                <p className="text-[11px] text-[#9DA1A9] mb-4">Side-by-side performance of all models</p>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={comparison}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                    <XAxis dataKey="model" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} unit="%" domain={[0, 100]} />
                    <Tooltip contentStyle={tipStyle} formatter={(v) => `${v}%`} />
                    <Bar dataKey="Accuracy" fill={C.teal} radius={[4, 4, 0, 0]} barSize={14} />
                    <Bar dataKey="Precision" fill={C.violet} radius={[4, 4, 0, 0]} barSize={14} />
                    <Bar dataKey="Recall" fill={C.orange} radius={[4, 4, 0, 0]} barSize={14} />
                    <Bar dataKey="F1" fill={C.blue} radius={[4, 4, 0, 0]} barSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Model Recommendation */}
          <Card className="bg-gradient-to-r from-teal-50 to-violet-50 border border-teal-100 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-teal-100 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-teal-700" strokeWidth={1.75} />
                </div>
                <div>
                  <h3 className="text-[14px] font-bold text-[#1A1D23]" style={{ fontFamily: 'Outfit' }}>Model Recommendation</h3>
                  <p className="text-[13px] text-[#5A5D65] leading-relaxed mt-1">
                    <strong>{bestModel.name}</strong> achieves the best F1 score of <strong>{(bestModel.f1 * 100).toFixed(1)}%</strong> with
                    accuracy of <strong>{(bestModel.acc * 100).toFixed(1)}%</strong>. For production use, we recommend this model for its
                    optimal balance between catching at-risk employees and minimizing false alarms.
                  </p>
                  <div className="flex gap-4 mt-3">
                    {Object.entries(data.metrics).map(([key, m]) => (
                      <div key={key} className={`text-center p-2 rounded-lg ${key === bestModel.key ? 'bg-white shadow-sm' : ''}`}>
                        <p className="text-[10px] text-[#9DA1A9]">{modelNames[key]}</p>
                        <p className="text-[14px] font-bold text-[#1A1D23]">F1: {(m.f1_score * 100).toFixed(0)}%</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* ========== FEATURE ANALYSIS TAB ========== */}
      {activeTab === 'features' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            {/* Feature Importance */}
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
              <CardContent className="p-5">
                <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Feature Importance</p>
                <p className="text-[11px] text-[#9DA1A9] mb-4">Top factors the {modelNames[activeModel]} weighs most heavily</p>
                <ResponsiveContainer width="100%" height={420}>
                  <BarChart data={featureImp.slice(0, 12)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="feature" type="category" tick={{ fontSize: 10, fill: '#7A7D85' }} axisLine={false} tickLine={false} width={155} />
                    <Tooltip contentStyle={tipStyle} formatter={(v) => v.toFixed(4)} />
                    <Bar dataKey="importance" fill={C.teal} radius={[0, 6, 6, 0]} barSize={14} name="Importance" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Mutual Information */}
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
              <CardContent className="p-5">
                <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Mutual Information Scores</p>
                <p className="text-[11px] text-[#9DA1A9] mb-4">Statistical relationship between each feature and attrition outcome</p>
                <ResponsiveContainer width="100%" height={420}>
                  <BarChart data={featureCorr.slice(0, 12)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="feature" type="category" tick={{ fontSize: 10, fill: '#7A7D85' }} axisLine={false} tickLine={false} width={155} />
                    <Tooltip contentStyle={tipStyle} formatter={(v) => v.toFixed(4)} />
                    <Bar dataKey="score" fill={C.violet} radius={[0, 6, 6, 0]} barSize={14} name="MI Score" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Feature Insights Cards */}
          <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up mb-6">
            <CardContent className="p-5">
              <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Key Feature Insights</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {featureImp.slice(0, 6).map((f, i) => (
                  <div key={i} className="p-3 bg-[#F5F5F0]/50 rounded-xl border border-[#ECECEA]">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-5 h-5 rounded-md bg-teal-100 flex items-center justify-center text-[10px] font-bold text-teal-700">#{i + 1}</div>
                      <span className="text-[12px] font-semibold text-[#1A1D23]">{f.feature}</span>
                    </div>
                    <p className="text-[11px] text-[#9DA1A9]">Importance: <strong className="text-[#5A5D65]">{(f.importance * 100).toFixed(1)}%</strong></p>
                    <div className="w-full h-1.5 bg-[#ECECEA] rounded-full mt-2">
                      <div className="h-full bg-gradient-to-r from-teal-500 to-teal-400 rounded-full" style={{ width: `${Math.min((f.importance / (featureImp[0]?.importance || 1)) * 100, 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* ========== DIAGNOSTICS TAB ========== */}
      {activeTab === 'diagnostics' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            {/* Prediction Distribution */}
            {predDist && (
              <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
                <CardContent className="p-5">
                  <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Prediction Distribution</p>
                  <p className="text-[11px] text-[#9DA1A9] mb-4">How the model distributes risk probabilities by actual outcome</p>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={distData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                      <XAxis dataKey="bin" tick={{ fontSize: 9, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 9, fill: '#9DA1A9' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tipStyle} />
                      <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
                      <Bar dataKey="stayed" fill={C.teal} name="Stayed" stackId="a" barSize={12} />
                      <Bar dataKey="left" fill={C.red} name="Left" stackId="a" barSize={12} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Calibration Curve */}
            {calData.length > 0 && (
              <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
                <CardContent className="p-5">
                  <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Calibration Curve</p>
                  <p className="text-[11px] text-[#9DA1A9] mb-4">How well predicted probabilities match actual outcomes</p>
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={calData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" />
                      <XAxis dataKey="predicted" tick={{ fontSize: 9, fill: '#C4C9D2' }} axisLine={false} tickLine={false} label={{ value: 'Predicted Probability', position: 'insideBottom', offset: -5, fontSize: 9, fill: '#9DA1A9' }} />
                      <YAxis tick={{ fontSize: 9, fill: '#C4C9D2' }} axisLine={false} tickLine={false} label={{ value: 'Actual Probability', angle: -90, position: 'insideLeft', fontSize: 9, fill: '#9DA1A9' }} />
                      <Tooltip contentStyle={tipStyle} />
                      <Line type="monotone" dataKey="actual" stroke={C.teal} strokeWidth={2.5} dot={{ fill: C.teal, r: 3 }} name="Calibration" />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Threshold Analysis */}
          {threshAnalysis.length > 0 && (
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up mb-6">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide">Threshold Analysis</p>
                    <p className="text-[11px] text-[#9DA1A9]">How different thresholds affect precision, recall, and accuracy</p>
                  </div>
                  <Badge className="bg-[#F5F5F0] text-[#5A5D65] text-[11px]">Optimal: {metrics.threshold}</Badge>
                </div>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={threshAnalysis}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" />
                    <XAxis dataKey="threshold" tick={{ fontSize: 9, fill: '#C4C9D2' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: '#C4C9D2' }} axisLine={false} tickLine={false} domain={[0, 1]} />
                    <Tooltip contentStyle={tipStyle} formatter={(v) => `${(v * 100).toFixed(1)}%`} />
                    <Legend iconType="line" iconSize={12} wrapperStyle={{ fontSize: 10 }} />
                    <Line type="monotone" dataKey="precision" stroke={C.violet} strokeWidth={2} dot={false} name="Precision" />
                    <Line type="monotone" dataKey="recall" stroke={C.orange} strokeWidth={2} dot={false} name="Recall" />
                    <Line type="monotone" dataKey="f1" stroke={C.blue} strokeWidth={2} dot={false} name="F1 Score" />
                    <Line type="monotone" dataKey="accuracy" stroke={C.teal} strokeWidth={2} dot={false} name="Accuracy" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* CV Fold Metrics */}
          {cvFolds.length > 0 && (
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up mb-6">
              <CardContent className="p-5">
                <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Cross-Validation Results (5-Fold)</p>
                <p className="text-[11px] text-[#9DA1A9] mb-4">Model stability across different data splits</p>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={cvFolds}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECECEA" vertical={false} />
                      <XAxis dataKey="fold" tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} tickFormatter={(v) => `Fold ${v}`} />
                      <YAxis tick={{ fontSize: 10, fill: '#9DA1A9' }} axisLine={false} tickLine={false} domain={[0, 1]} />
                      <Tooltip contentStyle={tipStyle} formatter={(v) => `${(v * 100).toFixed(1)}%`} />
                      <Legend iconType="circle" iconSize={7} wrapperStyle={{ fontSize: 10 }} />
                      <Bar dataKey="accuracy" fill={C.teal} radius={[4, 4, 0, 0]} barSize={12} name="Accuracy" />
                      <Bar dataKey="f1" fill={C.blue} radius={[4, 4, 0, 0]} barSize={12} name="F1" />
                      <Bar dataKey="auc" fill={C.violet} radius={[4, 4, 0, 0]} barSize={12} name="AUC" />
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="space-y-2">
                    {cvFolds.map(f => (
                      <div key={f.fold} className="flex items-center gap-3 p-2 bg-[#F5F5F0]/50 rounded-lg">
                        <span className="w-7 h-7 rounded-lg bg-teal-100 flex items-center justify-center text-[11px] font-bold text-teal-700">{f.fold}</span>
                        <div className="flex-1 grid grid-cols-5 gap-1 text-center">
                          <div><p className="text-[9px] text-[#C4C9D2]">Acc</p><p className="text-[11px] font-bold text-[#1A1D23]">{(f.accuracy * 100).toFixed(0)}%</p></div>
                          <div><p className="text-[9px] text-[#C4C9D2]">Prec</p><p className="text-[11px] font-bold text-[#1A1D23]">{(f.precision * 100).toFixed(0)}%</p></div>
                          <div><p className="text-[9px] text-[#C4C9D2]">Rec</p><p className="text-[11px] font-bold text-[#1A1D23]">{(f.recall * 100).toFixed(0)}%</p></div>
                          <div><p className="text-[9px] text-[#C4C9D2]">F1</p><p className="text-[11px] font-bold text-[#1A1D23]">{(f.f1 * 100).toFixed(0)}%</p></div>
                          <div><p className="text-[9px] text-[#C4C9D2]">AUC</p><p className="text-[11px] font-bold text-[#1A1D23]">{(f.auc * 100).toFixed(0)}%</p></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* ========== TRAINING DETAILS TAB ========== */}
      {activeTab === 'training' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
            {/* Training Info */}
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
              <CardContent className="p-5">
                <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Training Configuration</p>
                <div className="space-y-2">
                  <StatCard icon={Database} label="Total Samples" value={meta.total_samples?.toLocaleString()} sub={`${meta.train_samples} train / ${meta.test_samples} test`} />
                  <StatCard icon={Layers} label="Features" value={`${meta.num_features_selected} selected`} sub={`from ${meta.num_features_total} total features`} color={C.violet} />
                  <StatCard icon={Activity} label="Resampling" value={meta.resampling_method} sub={`${meta.resampled_samples?.toLocaleString()} balanced samples`} color={C.orange} />
                  <StatCard icon={GitBranch} label="Class Imbalance" value={`${meta.class_ratio}:1`} sub={`${meta.class_distribution?.stayed} stayed, ${meta.class_distribution?.left} left`} color={C.red} />
                  <StatCard icon={Target} label="Positive Rate" value={`${(meta.positive_rate * 100).toFixed(1)}%`} sub="Attrition percentage in dataset" color={C.blue} />
                </div>
              </CardContent>
            </Card>

            {/* Selected Features */}
            <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up">
              <CardContent className="p-5">
                <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-1">Top Selected Features</p>
                <p className="text-[11px] text-[#9DA1A9] mb-4">Features selected by {meta.feature_selection_method} for model training</p>
                <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                  {meta.selected_features?.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 p-2 bg-[#F5F5F0]/50 rounded-lg">
                      <span className="w-5 h-5 rounded-md bg-teal-100 flex items-center justify-center text-[9px] font-bold text-teal-700 shrink-0">{i + 1}</span>
                      <span className="text-[12px] text-[#5A5D65]">{f}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Cross-Validation Summary */}
          <Card className="bg-white/80 border-0 shadow-[0_1px_3px_rgba(0,0,0,0.04)] rounded-xl animate-fade-up mb-6">
            <CardContent className="p-5">
              <p className="text-xs font-semibold text-[#7A7D85] uppercase tracking-wide mb-4">Cross-Validation Summary (All Models)</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries(data.metrics).map(([key, m]) => (
                  <div key={key} className="p-4 bg-[#F5F5F0]/50 rounded-xl border border-[#ECECEA]">
                    <p className="text-[13px] font-bold text-[#1A1D23] mb-3" style={{ fontFamily: 'Outfit' }}>{modelNames[key]}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[10px] text-[#9DA1A9]">CV Accuracy</p>
                        <p className="text-[13px] font-bold text-[#1A1D23]">{(m.cv_acc_mean * 100).toFixed(1)}% <span className="text-[10px] font-normal text-[#C4C9D2]">{'\u00B1'}{(m.cv_acc_std * 100).toFixed(1)}</span></p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#9DA1A9]">CV F1</p>
                        <p className="text-[13px] font-bold text-[#1A1D23]">{(m.cv_f1_mean * 100).toFixed(1)}% <span className="text-[10px] font-normal text-[#C4C9D2]">{'\u00B1'}{(m.cv_f1_std * 100).toFixed(1)}</span></p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#9DA1A9]">CV Precision</p>
                        <p className="text-[13px] font-bold text-[#1A1D23]">{(m.cv_prec_mean * 100).toFixed(1)}% <span className="text-[10px] font-normal text-[#C4C9D2]">{'\u00B1'}{(m.cv_prec_std * 100).toFixed(1)}</span></p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[#9DA1A9]">CV Recall</p>
                        <p className="text-[13px] font-bold text-[#1A1D23]">{(m.cv_rec_mean * 100).toFixed(1)}% <span className="text-[10px] font-normal text-[#C4C9D2]">{'\u00B1'}{(m.cv_rec_std * 100).toFixed(1)}</span></p>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-[#ECECEA]">
                      <p className="text-[10px] text-[#9DA1A9]">Threshold: <strong className="text-[#5A5D65]">{m.threshold}</strong></p>
                      <p className="text-[10px] text-[#9DA1A9]">Brier Score: <strong className="text-[#5A5D65]">{m.brier_score?.toFixed(4)}</strong></p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
