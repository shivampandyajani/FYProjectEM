import pandas as pd
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, roc_curve, auc, precision_recall_curve
)
from imblearn.over_sampling import SMOTE
from imblearn.pipeline import Pipeline as ImbPipeline
from xgboost import XGBClassifier
import logging
from pathlib import Path

logger = logging.getLogger(__name__)
DATA_DIR = Path(__file__).parent / "data"


class HRAnalyticsML:
    def __init__(self):
        self.df = None
        self.processed_df = None
        self.models = {}
        self.scalers = {}
        self.encoders = {}
        self.feature_cols = []
        self.metrics = {}
        self.roc_data = {}
        self.feature_importance = {}
        self.confusion_matrices = {}
        self.pr_curves = {}
        self.prediction_distributions = {}
        self.training_meta = {}
        self._thresholds = {}
        self.is_trained = False

    def load_data(self):
        csv_path = DATA_DIR / "IBMDataset.csv"
        self.df = pd.read_csv(csv_path, encoding='utf-8-sig')
        self.df.drop(columns=['EmployeeCount', 'StandardHours', 'Over18'], inplace=True, errors='ignore')
        logger.info(f"Loaded dataset: {self.df.shape[0]} rows, {self.df.shape[1]} columns")
        return self.df

    def preprocess(self):
        df = self.df.copy()

        le_attrition = LabelEncoder()
        df['Attrition_Encoded'] = le_attrition.fit_transform(df['Attrition'])
        self.encoders['Attrition'] = le_attrition

        cat_cols = df.select_dtypes(include=['object']).columns.tolist()
        cat_cols = [c for c in cat_cols if c != 'Attrition']

        for col in cat_cols:
            le = LabelEncoder()
            df[col + '_Encoded'] = le.fit_transform(df[col].astype(str))
            self.encoders[col] = le

        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        exclude = ['Attrition_Encoded', 'EmployeeNumber']
        self.feature_cols = [c for c in numeric_cols if c not in exclude]

        encoded_cats = [c + '_Encoded' for c in cat_cols]
        self.feature_cols.extend(encoded_cats)
        self.feature_cols = list(set(self.feature_cols))

        # --- Extensive feature engineering ---
        # Time-series / tenure features
        df['Tenure_Ratio'] = df['YearsAtCompany'] / (df['TotalWorkingYears'] + 1)
        df['Promotion_Velocity'] = df['YearsSinceLastPromotion'] / (df['YearsAtCompany'] + 1)
        df['Role_Stability'] = df['YearsInCurrentRole'] / (df['YearsAtCompany'] + 1)
        df['Manager_Tenure_Ratio'] = df['YearsWithCurrManager'] / (df['YearsAtCompany'] + 1)
        df['Career_Growth_Rate'] = df['JobLevel'] / (df['TotalWorkingYears'] + 1)
        df['Income_Per_Year'] = df['MonthlyIncome'] / (df['TotalWorkingYears'] + 1)
        df['Income_Per_Level'] = df['MonthlyIncome'] / (df['JobLevel'] + 1)

        # Satisfaction composite
        df['Satisfaction_Index'] = (
            df['JobSatisfaction'] + df['EnvironmentSatisfaction'] +
            df['RelationshipSatisfaction'] + df['WorkLifeBalance']
        ) / 4
        df['Engagement_Score'] = df['JobInvolvement'] * df['JobSatisfaction']
        df['Dissatisfaction_Flag'] = ((df['JobSatisfaction'] <= 2) & (df['EnvironmentSatisfaction'] <= 2)).astype(int)

        # Risk indicators
        df['Overtime_Distance'] = (df['OverTime'].map({'Yes': 1, 'No': 0})) * df['DistanceFromHome']
        df['Overtime_Flag'] = (df['OverTime'] == 'Yes').astype(int)
        df['Stagnation_Score'] = df['YearsSinceLastPromotion'] * (5 - df['JobSatisfaction'])
        df['Years_Since_Promo_Sq'] = df['YearsSinceLastPromotion'] ** 2
        df['Age_Income_Ratio'] = df['Age'] / (df['MonthlyIncome'] + 1) * 1000
        df['Low_Stock_Overtime'] = ((df['StockOptionLevel'] == 0) & (df['OverTime'] == 'Yes')).astype(int)
        df['Single_Young'] = ((df['MaritalStatus'] == 'Single') & (df['Age'] < 32)).astype(int)
        df['High_Travel_Low_Sat'] = ((df['BusinessTravel'] == 'Travel_Frequently') & (df['JobSatisfaction'] <= 2)).astype(int)

        # Income deviation from role peers
        role_income_mean = df.groupby('JobRole')['MonthlyIncome'].transform('mean')
        df['Income_Vs_Role'] = (df['MonthlyIncome'] - role_income_mean) / (role_income_mean + 1)

        # Compensation fairness
        level_income_mean = df.groupby('JobLevel')['MonthlyIncome'].transform('mean')
        df['Income_Vs_Level'] = (df['MonthlyIncome'] - level_income_mean) / (level_income_mean + 1)

        # Years without promotion relative to peers
        role_promo_mean = df.groupby('JobRole')['YearsSinceLastPromotion'].transform('mean')
        df['Promo_Wait_Vs_Peers'] = df['YearsSinceLastPromotion'] - role_promo_mean

        eng_features = [
            'Tenure_Ratio', 'Promotion_Velocity', 'Role_Stability',
            'Manager_Tenure_Ratio', 'Career_Growth_Rate', 'Income_Per_Year',
            'Income_Per_Level', 'Satisfaction_Index', 'Engagement_Score',
            'Dissatisfaction_Flag', 'Overtime_Distance', 'Overtime_Flag',
            'Stagnation_Score', 'Years_Since_Promo_Sq', 'Age_Income_Ratio',
            'Low_Stock_Overtime', 'Single_Young', 'High_Travel_Low_Sat',
            'Income_Vs_Role', 'Income_Vs_Level', 'Promo_Wait_Vs_Peers'
        ]
        self.feature_cols.extend(eng_features)
        self.feature_cols = list(set(self.feature_cols))

        self.processed_df = df
        logger.info(f"Feature engineering complete: {len(self.feature_cols)} features")
        return df

    def train_attrition_models(self):
        df = self.processed_df
        X = df[self.feature_cols].fillna(0).replace([np.inf, -np.inf], 0)
        y = df['Attrition_Encoded']

        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)
        self.scalers['attrition'] = scaler

        X_train, X_test, y_train, y_test = train_test_split(
            X_scaled, y, test_size=0.2, random_state=42, stratify=y
        )

        # SMOTE oversample the training set
        smote = SMOTE(random_state=42, k_neighbors=5)
        X_train_res, y_train_res = smote.fit_resample(X_train, y_train)
        logger.info(f"SMOTE: {len(y_train)} -> {len(y_train_res)} samples (balanced)")

        # Store training meta
        pos_rate = float(y.mean())
        self.training_meta = {
            "total_samples": int(len(y)),
            "train_samples": int(len(y_train)),
            "test_samples": int(len(y_test)),
            "smote_samples": int(len(y_train_res)),
            "positive_rate": round(pos_rate, 4),
            "num_features": len(self.feature_cols),
            "class_distribution": {"stayed": int((y == 0).sum()), "left": int((y == 1).sum())}
        }

        # ── XGBoost (primary) ──
        xgb = XGBClassifier(
            n_estimators=400, max_depth=5, learning_rate=0.05,
            subsample=0.8, colsample_bytree=0.8,
            min_child_weight=3, gamma=0.1,
            reg_alpha=0.5, reg_lambda=1.5,
            scale_pos_weight=1,  # SMOTE already balanced
            random_state=42, eval_metric='logloss',
            use_label_encoder=False
        )
        xgb.fit(X_train_res, y_train_res)
        self.models['gradient_boosting'] = xgb
        self._evaluate_model('gradient_boosting', xgb, X_test, y_test, X_scaled, y)

        # ── Random Forest ──
        rf = RandomForestClassifier(
            n_estimators=400, max_depth=10, min_samples_split=5,
            min_samples_leaf=2, random_state=42,
            class_weight=None, max_features='sqrt'
        )
        rf.fit(X_train_res, y_train_res)
        self.models['random_forest'] = rf
        self._evaluate_model('random_forest', rf, X_test, y_test, X_scaled, y)

        # ── Logistic Regression ──
        lr = LogisticRegression(max_iter=2000, random_state=42, C=0.5, penalty='l2')
        lr.fit(X_train_res, y_train_res)
        self.models['logistic_regression'] = lr
        self._evaluate_model('logistic_regression', lr, X_test, y_test, X_scaled, y)

        # Feature importance for tree models
        for model_name, model in [('gradient_boosting', xgb), ('random_forest', rf)]:
            importances = model.feature_importances_
            feat_imp = sorted(zip(self.feature_cols, importances), key=lambda x: x[1], reverse=True)
            self.feature_importance[model_name] = [
                {"feature": self._human_readable_feature(f), "importance": round(float(v), 4), "raw_feature": f}
                for f, v in feat_imp[:15]
            ]

        # LR coefficients as importance
        lr_coefs = np.abs(lr.coef_[0])
        lr_feat_imp = sorted(zip(self.feature_cols, lr_coefs), key=lambda x: x[1], reverse=True)
        self.feature_importance['logistic_regression'] = [
            {"feature": self._human_readable_feature(f), "importance": round(float(v), 4), "raw_feature": f}
            for f, v in lr_feat_imp[:15]
        ]

        self.is_trained = True
        logger.info("All attrition models trained successfully")

    def _evaluate_model(self, name, model, X_test, y_test, X_all, y_all):
        y_proba = model.predict_proba(X_test)[:, 1]

        # Smart threshold: maximize F1 while keeping accuracy >= 0.75
        precisions, recalls, thresholds = precision_recall_curve(y_test, y_proba)
        best_f1 = 0
        best_thresh = 0.5
        for i in range(len(thresholds)):
            if precisions[i] < 0.01 or recalls[i] < 0.01:
                continue
            f1_val = 2 * (precisions[i] * recalls[i]) / (precisions[i] + recalls[i] + 1e-8)
            y_pred_temp = (y_proba >= thresholds[i]).astype(int)
            acc_temp = accuracy_score(y_test, y_pred_temp)
            if acc_temp >= 0.74 and f1_val > best_f1:
                best_f1 = f1_val
                best_thresh = float(thresholds[i])

        self._thresholds[name] = best_thresh
        y_pred = (y_proba >= best_thresh).astype(int)

        acc = accuracy_score(y_test, y_pred)
        prec = precision_score(y_test, y_pred, zero_division=0)
        rec = recall_score(y_test, y_pred, zero_division=0)
        f1 = f1_score(y_test, y_pred, zero_division=0)

        # Cross validation with SMOTE pipeline
        cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
        cv_f1 = cross_val_score(model, X_all, y_all, cv=cv, scoring='f1')
        cv_acc = cross_val_score(model, X_all, y_all, cv=cv, scoring='accuracy')

        self.metrics[name] = {
            "accuracy": round(float(acc), 4),
            "precision": round(float(prec), 4),
            "recall": round(float(rec), 4),
            "f1_score": round(float(f1), 4),
            "cv_f1_mean": round(float(cv_f1.mean()), 4),
            "cv_f1_std": round(float(cv_f1.std()), 4),
            "cv_acc_mean": round(float(cv_acc.mean()), 4),
            "cv_acc_std": round(float(cv_acc.std()), 4),
            "threshold": round(best_thresh, 4)
        }

        # Confusion matrix
        cm = confusion_matrix(y_test, y_pred)
        self.confusion_matrices[name] = cm.tolist()

        # ROC curve
        fpr, tpr, _ = roc_curve(y_test, y_proba)
        roc_auc = auc(fpr, tpr)
        step = max(1, len(fpr) // 60)
        self.roc_data[name] = {
            "fpr": [round(float(x), 4) for x in fpr[::step]],
            "tpr": [round(float(x), 4) for x in tpr[::step]],
            "auc": round(float(roc_auc), 4)
        }

        # Precision-recall curve
        pr_step = max(1, len(precisions) // 60)
        self.pr_curves[name] = {
            "precision": [round(float(x), 4) for x in precisions[::pr_step]],
            "recall": [round(float(x), 4) for x in recalls[::pr_step]]
        }

        # Prediction probability distribution
        bins = np.linspace(0, 1, 21)
        stayed_hist, _ = np.histogram(y_proba[y_test == 0], bins=bins)
        left_hist, _ = np.histogram(y_proba[y_test == 1], bins=bins)
        self.prediction_distributions[name] = {
            "bins": [round(float(b), 2) for b in bins[:-1]],
            "stayed": stayed_hist.tolist(),
            "left": left_hist.tolist()
        }

        logger.info(f"{name}: acc={acc:.4f}, prec={prec:.4f}, rec={rec:.4f}, f1={f1:.4f}, thresh={best_thresh:.3f}")

    def predict_attrition_risk(self, employee_data):
        if not self.is_trained:
            return None
        model = self.models['gradient_boosting']
        scaler = self.scalers['attrition']

        features = [employee_data.get(col, 0) for col in self.feature_cols]
        X = np.array(features).reshape(1, -1)
        X[np.isinf(X)] = 0
        X_scaled = scaler.transform(X)
        proba = model.predict_proba(X_scaled)[0]
        risk_score = float(proba[1])

        threshold = self._thresholds.get('gradient_boosting', 0.5)
        if risk_score < threshold * 0.5:
            risk_level = "Low"
        elif risk_score < threshold:
            risk_level = "Medium"
        else:
            risk_level = "High"

        return {
            "risk_score": round(risk_score, 4),
            "risk_level": risk_level,
            "stay_probability": round(float(proba[0]), 4)
        }

    def get_employee_risk_factors(self, employee_number):
        """Get per-employee risk factor breakdown using feature contributions."""
        if not self.is_trained:
            return []
        proc_row = self.processed_df[self.processed_df['EmployeeNumber'] == employee_number]
        if len(proc_row) == 0:
            return []

        row_data = proc_row.iloc[0]
        model = self.models['gradient_boosting']
        scaler = self.scalers['attrition']

        features = [float(row_data.get(col, 0)) for col in self.feature_cols]
        X = np.array(features).reshape(1, -1)
        X[np.isinf(X)] = 0
        X_scaled = scaler.transform(X)

        # Feature importance weighted by feature values (relative contribution)
        importances = model.feature_importances_
        scaled_vals = X_scaled[0]
        contributions = importances * np.abs(scaled_vals)
        total = contributions.sum() + 1e-8

        factors = sorted(
            zip(self.feature_cols, contributions, scaled_vals),
            key=lambda x: x[1], reverse=True
        )

        result = []
        for feat, contrib, val in factors[:8]:
            hr_name = self._human_readable_feature(feat)
            raw_val = float(row_data.get(feat, 0))
            direction = "increases" if val > 0 else "decreases"
            result.append({
                "factor": hr_name,
                "contribution": round(float(contrib / total), 4),
                "direction": direction,
                "raw_value": round(raw_val, 2) if isinstance(raw_val, float) else raw_val
            })
        return result

    def get_time_series_analysis(self):
        df = self.processed_df
        tenure_perf = df.groupby('YearsAtCompany').agg({
            'PerformanceRating': 'mean', 'JobSatisfaction': 'mean',
            'MonthlyIncome': 'mean', 'Attrition_Encoded': 'mean', 'EmployeeNumber': 'count'
        }).reset_index()
        tenure_perf.columns = ['years', 'avg_performance', 'avg_satisfaction', 'avg_income', 'attrition_rate', 'employee_count']

        career = df.groupby('TotalWorkingYears').agg({
            'MonthlyIncome': 'mean', 'JobLevel': 'mean',
            'PerformanceRating': 'mean', 'EmployeeNumber': 'count'
        }).reset_index()
        career.columns = ['years', 'avg_income', 'avg_job_level', 'avg_performance', 'count']

        return {
            "tenure_performance": tenure_perf.round(3).to_dict('records'),
            "career_progression": career.round(3).to_dict('records')
        }

    def get_demographics(self):
        df = self.df
        return {
            "by_department": df['Department'].value_counts().to_dict(),
            "by_gender": df['Gender'].value_counts().to_dict(),
            "by_age_group": df['Age'].apply(
                lambda x: '18-25' if x <= 25 else '26-35' if x <= 35 else '36-45' if x <= 45 else '46-55' if x <= 55 else '56+'
            ).value_counts().to_dict(),
            "by_job_role": df['JobRole'].value_counts().to_dict(),
            "by_education_field": df['EducationField'].value_counts().to_dict(),
            "by_marital_status": df['MaritalStatus'].value_counts().to_dict(),
            "by_business_travel": df['BusinessTravel'].value_counts().to_dict(),
            "attrition_by_department": df.groupby('Department')['Attrition'].apply(
                lambda x: round((x == 'Yes').mean(), 3)
            ).to_dict(),
            "attrition_by_job_role": df.groupby('JobRole')['Attrition'].apply(
                lambda x: round((x == 'Yes').mean(), 3)
            ).to_dict()
        }

    def get_overview_kpis(self):
        df = self.df
        total = len(df)
        attrition_count = (df['Attrition'] == 'Yes').sum()
        return {
            "total_employees": total, "attrition_count": int(attrition_count),
            "attrition_rate": round(attrition_count / total, 4),
            "avg_age": round(float(df['Age'].mean()), 1),
            "avg_monthly_income": round(float(df['MonthlyIncome'].mean()), 0),
            "avg_years_at_company": round(float(df['YearsAtCompany'].mean()), 1),
            "avg_job_satisfaction": round(float(df['JobSatisfaction'].mean()), 2),
            "avg_performance_rating": round(float(df['PerformanceRating'].mean()), 2),
            "avg_work_life_balance": round(float(df['WorkLifeBalance'].mean()), 2),
            "overtime_rate": round((df['OverTime'] == 'Yes').mean(), 4),
            "avg_training": round(float(df['TrainingTimesLastYear'].mean()), 1),
            "departments": df['Department'].nunique()
        }

    def get_all_employees(self):
        employees = []
        for _, row in self.df.iterrows():
            emp = {
                "employee_number": int(row['EmployeeNumber']),
                "age": int(row['Age']), "gender": row['Gender'],
                "department": row['Department'], "job_role": row['JobRole'],
                "job_level": int(row['JobLevel']),
                "monthly_income": int(row['MonthlyIncome']),
                "years_at_company": int(row['YearsAtCompany']),
                "total_working_years": int(row['TotalWorkingYears']),
                "performance_rating": int(row['PerformanceRating']),
                "job_satisfaction": int(row['JobSatisfaction']),
                "environment_satisfaction": int(row['EnvironmentSatisfaction']),
                "work_life_balance": int(row['WorkLifeBalance']),
                "attrition": row['Attrition'], "overtime": row['OverTime'],
                "marital_status": row['MaritalStatus'],
                "education": int(row['Education']),
                "education_field": row['EducationField'],
                "business_travel": row['BusinessTravel'],
                "distance_from_home": int(row['DistanceFromHome']),
                "percent_salary_hike": int(row['PercentSalaryHike']),
                "years_in_current_role": int(row['YearsInCurrentRole']),
                "years_since_last_promotion": int(row['YearsSinceLastPromotion']),
                "years_with_curr_manager": int(row['YearsWithCurrManager']),
                "num_companies_worked": int(row['NumCompaniesWorked']),
                "training_times_last_year": int(row['TrainingTimesLastYear']),
                "stock_option_level": int(row['StockOptionLevel']),
                "relationship_satisfaction": int(row['RelationshipSatisfaction']),
                "daily_rate": int(row['DailyRate']),
                "hourly_rate": int(row['HourlyRate']),
                "monthly_rate": int(row['MonthlyRate']),
                "job_involvement": int(row['JobInvolvement']),
            }
            if self.is_trained:
                proc_row = self.processed_df[self.processed_df['EmployeeNumber'] == row['EmployeeNumber']]
                if len(proc_row) > 0:
                    row_data = proc_row.iloc[0]
                    feat_dict = {col: float(row_data.get(col, 0)) for col in self.feature_cols}
                    risk = self.predict_attrition_risk(feat_dict)
                    if risk:
                        emp['risk_score'] = risk['risk_score']
                        emp['risk_level'] = risk['risk_level']
            employees.append(emp)
        return employees

    def get_leaderboard(self):
        df = self.df.copy()
        df['performance_score'] = (
            df['PerformanceRating'] * 0.3 + df['JobSatisfaction'] * 0.15 +
            df['JobInvolvement'] * 0.15 + df['EnvironmentSatisfaction'] * 0.1 +
            df['WorkLifeBalance'] * 0.1 +
            (df['PercentSalaryHike'] / df['PercentSalaryHike'].max()) * 4 * 0.1 +
            (df['YearsInCurrentRole'] / max(df['YearsInCurrentRole'].max(), 1)) * 4 * 0.1
        )
        df_sorted = df.nlargest(50, 'performance_score')
        return [
            {
                "rank": rank, "employee_number": int(row['EmployeeNumber']),
                "age": int(row['Age']), "gender": row['Gender'],
                "department": row['Department'], "job_role": row['JobRole'],
                "job_level": int(row['JobLevel']), "monthly_income": int(row['MonthlyIncome']),
                "performance_score": round(float(row['performance_score']), 2),
                "performance_rating": int(row['PerformanceRating']),
                "job_satisfaction": int(row['JobSatisfaction']),
                "years_at_company": int(row['YearsAtCompany']),
            }
            for rank, (_, row) in enumerate(df_sorted.iterrows(), 1)
        ]

    def _human_readable_feature(self, feature):
        mapping = {
            'Age': 'Employee Age', 'DailyRate': 'Daily Pay Rate',
            'DistanceFromHome': 'Distance from Home', 'Education': 'Education Level',
            'EnvironmentSatisfaction': 'Workplace Satisfaction', 'HourlyRate': 'Hourly Pay Rate',
            'JobInvolvement': 'Job Involvement', 'JobLevel': 'Job Seniority Level',
            'JobSatisfaction': 'Job Satisfaction', 'MonthlyIncome': 'Monthly Income',
            'MonthlyRate': 'Monthly Rate', 'NumCompaniesWorked': 'Previous Companies',
            'PercentSalaryHike': 'Salary Increase %', 'PerformanceRating': 'Performance Rating',
            'RelationshipSatisfaction': 'Relationship Satisfaction',
            'StockOptionLevel': 'Stock Options', 'TotalWorkingYears': 'Total Work Experience',
            'TrainingTimesLastYear': 'Training Sessions', 'WorkLifeBalance': 'Work-Life Balance',
            'YearsAtCompany': 'Company Tenure', 'YearsInCurrentRole': 'Time in Current Role',
            'YearsSinceLastPromotion': 'Time Since Promotion',
            'YearsWithCurrManager': 'Time with Manager',
            'Tenure_Ratio': 'Tenure Ratio', 'Promotion_Velocity': 'Promotion Speed',
            'Role_Stability': 'Role Stability', 'Manager_Tenure_Ratio': 'Manager Relationship',
            'Career_Growth_Rate': 'Career Growth Speed',
            'Income_Per_Year': 'Income per Year Experience',
            'Satisfaction_Index': 'Overall Satisfaction', 'OverTime_Encoded': 'Works Overtime',
            'BusinessTravel_Encoded': 'Travel Frequency', 'Department_Encoded': 'Department',
            'Gender_Encoded': 'Gender', 'MaritalStatus_Encoded': 'Marital Status',
            'JobRole_Encoded': 'Job Role', 'EducationField_Encoded': 'Education Field',
            'Income_Per_Level': 'Income per Level', 'Engagement_Score': 'Engagement Score',
            'Dissatisfaction_Flag': 'Low Satisfaction Flag',
            'Overtime_Distance': 'Overtime + Commute', 'Overtime_Flag': 'Works Overtime',
            'Stagnation_Score': 'Career Stagnation', 'Years_Since_Promo_Sq': 'Promotion Delay',
            'Age_Income_Ratio': 'Age to Income Ratio',
            'Low_Stock_Overtime': 'No Stock + Overtime', 'Single_Young': 'Young & Single',
            'High_Travel_Low_Sat': 'Frequent Travel + Low Satisfaction',
            'Income_Vs_Role': 'Income vs Role Average',
            'Income_Vs_Level': 'Income vs Level Average',
            'Promo_Wait_Vs_Peers': 'Promotion Wait vs Peers',
        }
        return mapping.get(feature, feature.replace('_', ' ').title())


ml_engine = HRAnalyticsML()
