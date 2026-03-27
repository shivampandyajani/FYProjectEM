# PerforML - HR Analytics & Performance Prediction Platform

## Problem Statement
Build an industry-grade time series modeling software to analyze and predict work performance using IBM HR Dataset. Role-based auth (manager/employee), PowerBI-style dashboard with ML model insights, employee directory, performance analytics, attrition risk analysis, and leaderboard.

## Architecture
- **Backend**: FastAPI + MongoDB + scikit-learn (Gradient Boosting, Random Forest, Logistic Regression)
- **Frontend**: React + Recharts + Tailwind + Shadcn UI
- **Auth**: JWT-based with Manager/Employee roles
- **ML Pipeline**: Feature engineering with time-series features, class balancing, optimal threshold tuning

## User Personas
1. **Manager/HR Leader**: Sees executive overview, employee directory, performance analytics, attrition risk, ML insights, leaderboard
2. **Employee**: Sees own performance dashboard, leaderboard with personal ranking

## Design System (Overhauled March 27, 2026)
- Dark sidebar (#1A1D23) with no branding, nav items start from top
- Warm off-white background (#F5F5F0)
- Teal (#0D9373) + Violet (#7C3AED) + Orange (#E8864A) accent system
- Outfit headings + DM Sans body fonts
- Micro-animations, glass-morphism cards, gradient accent bars
- Emergent badge hidden via CSS

## What's Been Implemented (March 27, 2026)
- Login page with split-screen design, role-based auth (Manager: admin/admin123, Employee: EmployeeNumber/emp123)
- Executive Overview Dashboard with 8 KPIs, tenure-performance chart, department distribution
- Employee Directory with search, department/role/risk filters, 1470 employees
- Performance Analytics: rating distribution, department satisfaction radar, career progression, income by role, overtime impact
- Attrition Risk Analysis: by age, tenure, overtime, travel, satisfaction; high-risk employees table
- ML Model Insights: 3 model tabs with accuracy/precision/recall/F1 gauges, feature importance, ROC curves, confusion matrices, model comparison
- Top Performers Leaderboard with composite scoring, top-3 podium cards
- Individual Employee Profile with satisfaction radar, peer comparison, career milestones
- Employee Self-Service: personal performance dashboard, department comparison, rank display

## ML Model Metrics
- Gradient Boosting: Accuracy 84%, Recall 55%, Precision 51%
- Random Forest: Accuracy 82%, Recall 57%, Precision 45%
- Logistic Regression: Accuracy 87%, Recall 53%, Precision 61%

## Prioritized Backlog
### P0 (Complete)
- [x] Role-based authentication
- [x] ML model training with high accuracy
- [x] All dashboard pages
- [x] Employee directory and profiles

### P1 (Next)
- [ ] Export reports to PDF/CSV
- [ ] Date range filters for time-series charts
- [ ] Employee data update functionality for managers

### P2 (Future)
- [ ] Email notifications for high-risk attrition alerts
- [ ] Custom model retraining with new data
- [ ] Department comparison dashboards
- [ ] Trend forecasting with predicted future performance lines
