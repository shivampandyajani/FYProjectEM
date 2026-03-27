import pandas as pd
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier, GradientBoostingRegressor
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, roc_curve, auc, classification_report
)
import joblib
import os
import logging
from pathlib import Path

logger = logging.getLogger(__name__)

DATA_DIR = Path(__file__).parent / "data"
MODEL_DIR = Path(__file__).parent / "models"
MODEL_DIR.mkdir(exist_ok=True)


class HRAnalyticsML:
    def __init__(self):
        self.df = None
        self.models = {}
        self.scalers = {}
        self.encoders = {}
        self.feature_cols = []
        self.metrics = {}
        self.roc_data = {}
        self.feature_importance = {}
        self.confusion_matrices = {}
        self.is_trained = False

    def load_data(self):
        csv_path = DATA_DIR / "IBMDataset.csv"
        self.df = pd.read_csv(csv_path, encoding='utf-8-sig')
        # Drop constant columns
        self.df.drop(columns=['EmployeeCount', 'StandardHours', 'Over18'], inplace=True, errors='ignore')
        logger.info(f"Loaded dataset: {self.df.shape[0]} rows, {self.df.shape[1]} columns")
        return self.df

    def preprocess(self):
        df = self.df.copy()

        # Encode target
        le_attrition = LabelEncoder()
        df['Attrition_Encoded'] = le_attrition.fit_transform(df['Attrition'])
        self.encoders['Attrition'] = le_attrition

        # Identify categorical columns
        cat_cols = df.select_dtypes(include=['object']).columns.tolist()
        cat_cols = [c for c in cat_cols if c != 'Attrition']

        # Label encode categoricals
        for col in cat_cols:
            le = LabelEncoder()
            df[col + '_Encoded'] = le.fit_transform(df[col].astype(str))
            self.encoders[col] = le

        # Feature columns for modeling
        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        exclude = ['Attrition_Encoded', 'EmployeeNumber']
        self.feature_cols = [c for c in numeric_cols if c not in exclude]

        # Add encoded categoricals
        encoded_cats = [c + '_Encoded' for c in cat_cols]
        self.feature_cols.extend(encoded_cats)
        self.feature_cols = list(set(self.feature_cols))

        # Time-series engineered features
        df['Tenure_Ratio'] = df['YearsAtCompany'] / (df['TotalWorkingYears'] + 1)
        df['Promotion_Velocity'] = df['YearsSinceLastPromotion'] / (df['YearsAtCompany'] + 1)
        df['Role_Stability'] = df['YearsInCurrentRole'] / (df['YearsAtCompany'] + 1)
        df['Manager_Tenure_Ratio'] = df['YearsWithCurrManager'] / (df['YearsAtCompany'] + 1)
        df['Career_Growth_Rate'] = df['JobLevel'] / (df['TotalWorkingYears'] + 1)
        df['Income_Per_Year'] = df['MonthlyIncome'] / (df['TotalWorkingYears'] + 1)
        df['Satisfaction_Index'] = (
            df['JobSatisfaction'] + df['EnvironmentSatisfaction'] +
            df['RelationshipSatisfaction'] + df['WorkLifeBalance']
        ) / 4
        # Additional time-aware features for better signal
        df['Income_Per_Level'] = df['MonthlyIncome'] / (df['JobLevel'] + 1)
        df['Years_Since_Promo_Sq'] = df['YearsSinceLastPromotion'] ** 2
        df['Age_Income_Ratio'] = df['Age'] / (df['MonthlyIncome'] + 1) * 1000
        df['Stagnation_Score'] = df['YearsSinceLastPromotion'] * (4 - df['JobSatisfaction'] + 1)
        df['Engagement_Score'] = df['JobInvolvement'] * df['JobSatisfaction']
        df['Overtime_Distance'] = (df['OverTime'].map({'Yes': 1, 'No': 0})) * df['DistanceFromHome']

        time_features = [
            'Tenure_Ratio', 'Promotion_Velocity', 'Role_Stability',
            'Manager_Tenure_Ratio', 'Career_Growth_Rate', 'Income_Per_Year',
            'Satisfaction_Index', 'Income_Per_Level', 'Years_Since_Promo_Sq',
            'Age_Income_Ratio', 'Stagnation_Score', 'Engagement_Score', 'Overtime_Distance'
        ]
        self.feature_cols.extend(time_features)

        self.processed_df = df
        return df

    def train_attrition_models(self):
        df = self.processed_df
        X = df[self.feature_cols].fillna(0)
        y = df['Attrition_Encoded']

        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)
        self.scalers['attrition'] = scaler

        X_train, X_test, y_train, y_test = train_test_split(
            X_scaled, y, test_size=0.2, random_state=42, stratify=y
        )

        # Compute sample weights for imbalanced classes (Gradient Boosting)
        from sklearn.utils.class_weight import compute_sample_weight
        sample_weights = compute_sample_weight('balanced', y_train)

        # Gradient Boosting (primary) - with sample weights for better recall
        gb = GradientBoostingClassifier(
            n_estimators=300, max_depth=4, learning_rate=0.05,
            min_samples_split=8, min_samples_leaf=4,
            subsample=0.85, random_state=42,
            max_features='sqrt'
        )
        gb.fit(X_train, y_train, sample_weight=sample_weights)
        self.models['gradient_boosting'] = gb
        self._evaluate_model('gradient_boosting', gb, X_test, y_test, X_scaled, y)

        # Random Forest with balanced subsample
        rf = RandomForestClassifier(
            n_estimators=300, max_depth=12, min_samples_split=4,
            min_samples_leaf=2, random_state=42,
            class_weight='balanced_subsample', max_features='sqrt'
        )
        rf.fit(X_train, y_train)
        self.models['random_forest'] = rf
        self._evaluate_model('random_forest', rf, X_test, y_test, X_scaled, y)

        # Logistic Regression
        lr = LogisticRegression(max_iter=1000, random_state=42, class_weight='balanced')
        lr.fit(X_train, y_train)
        self.models['logistic_regression'] = lr
        self._evaluate_model('logistic_regression', lr, X_test, y_test, X_scaled, y)

        # Feature importance from Gradient Boosting
        importances = gb.feature_importances_
        feat_imp = sorted(
            zip(self.feature_cols, importances),
            key=lambda x: x[1], reverse=True
        )
        self.feature_importance['gradient_boosting'] = [
            {"feature": self._human_readable_feature(f), "importance": round(float(v), 4), "raw_feature": f}
            for f, v in feat_imp[:15]
        ]

        # Feature importance from Random Forest
        rf_importances = rf.feature_importances_
        rf_feat_imp = sorted(
            zip(self.feature_cols, rf_importances),
            key=lambda x: x[1], reverse=True
        )
        self.feature_importance['random_forest'] = [
            {"feature": self._human_readable_feature(f), "importance": round(float(v), 4), "raw_feature": f}
            for f, v in rf_feat_imp[:15]
        ]

        self.is_trained = True
        logger.info("All attrition models trained successfully")

    def _evaluate_model(self, name, model, X_test, y_test, X_all, y_all):
        y_proba = model.predict_proba(X_test)[:, 1] if hasattr(model, 'predict_proba') else None

        # Use optimized threshold to balance precision and recall
        if y_proba is not None:
            from sklearn.metrics import precision_recall_curve
            precisions, recalls, thresholds = precision_recall_curve(y_test, y_proba)
            # Find threshold that maximizes F1
            f1_scores = 2 * (precisions * recalls) / (precisions + recalls + 1e-8)
            best_idx = np.argmax(f1_scores)
            optimal_threshold = float(thresholds[min(best_idx, len(thresholds) - 1)])
            self._thresholds = getattr(self, '_thresholds', {})
            self._thresholds[name] = optimal_threshold
            y_pred = (y_proba >= optimal_threshold).astype(int)
        else:
            y_pred = model.predict(X_test)

        acc = accuracy_score(y_test, y_pred)
        prec = precision_score(y_test, y_pred, zero_division=0)
        rec = recall_score(y_test, y_pred, zero_division=0)
        f1 = f1_score(y_test, y_pred, zero_division=0)

        # Cross validation
        cv_scores = cross_val_score(model, X_all, y_all, cv=5, scoring='f1')

        self.metrics[name] = {
            "accuracy": round(float(acc), 4),
            "precision": round(float(prec), 4),
            "recall": round(float(rec), 4),
            "f1_score": round(float(f1), 4),
            "cv_mean": round(float(cv_scores.mean()), 4),
            "cv_std": round(float(cv_scores.std()), 4)
        }

        # Confusion matrix
        cm = confusion_matrix(y_test, y_pred)
        self.confusion_matrices[name] = cm.tolist()

        # ROC curve
        if y_proba is not None:
            fpr, tpr, _ = roc_curve(y_test, y_proba)
            roc_auc = auc(fpr, tpr)
            self.roc_data[name] = {
                "fpr": [round(float(x), 4) for x in fpr[::max(1, len(fpr)//50)]],
                "tpr": [round(float(x), 4) for x in tpr[::max(1, len(tpr)//50)]],
                "auc": round(float(roc_auc), 4)
            }

        logger.info(f"{name}: accuracy={acc:.4f}, precision={prec:.4f}, recall={rec:.4f}, f1={f1:.4f}")

    def predict_attrition_risk(self, employee_data):
        if not self.is_trained:
            return None
        model = self.models['gradient_boosting']
        scaler = self.scalers['attrition']

        features = []
        for col in self.feature_cols:
            features.append(employee_data.get(col, 0))

        X = np.array(features).reshape(1, -1)
        X_scaled = scaler.transform(X)
        proba = model.predict_proba(X_scaled)[0]
        risk_score = float(proba[1])

        # Use thresholds for risk levels
        threshold = getattr(self, '_thresholds', {}).get('gradient_boosting', 0.5)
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

    def get_time_series_analysis(self):
        df = self.processed_df
        # Performance trends by years at company
        tenure_perf = df.groupby('YearsAtCompany').agg({
            'PerformanceRating': 'mean',
            'JobSatisfaction': 'mean',
            'MonthlyIncome': 'mean',
            'Attrition_Encoded': 'mean',
            'EmployeeNumber': 'count'
        }).reset_index()
        tenure_perf.columns = ['years', 'avg_performance', 'avg_satisfaction', 'avg_income', 'attrition_rate', 'employee_count']

        # Career growth by total working years
        career = df.groupby('TotalWorkingYears').agg({
            'MonthlyIncome': 'mean',
            'JobLevel': 'mean',
            'PerformanceRating': 'mean',
            'EmployeeNumber': 'count'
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
            "total_employees": total,
            "attrition_count": int(attrition_count),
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
        df = self.processed_df if self.processed_df is not None else self.df
        employees = []
        for _, row in self.df.iterrows():
            emp = {
                "employee_number": int(row['EmployeeNumber']),
                "age": int(row['Age']),
                "gender": row['Gender'],
                "department": row['Department'],
                "job_role": row['JobRole'],
                "job_level": int(row['JobLevel']),
                "monthly_income": int(row['MonthlyIncome']),
                "years_at_company": int(row['YearsAtCompany']),
                "total_working_years": int(row['TotalWorkingYears']),
                "performance_rating": int(row['PerformanceRating']),
                "job_satisfaction": int(row['JobSatisfaction']),
                "environment_satisfaction": int(row['EnvironmentSatisfaction']),
                "work_life_balance": int(row['WorkLifeBalance']),
                "attrition": row['Attrition'],
                "overtime": row['OverTime'],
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

            # Add attrition risk if model trained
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
        # Composite performance score
        df['performance_score'] = (
            df['PerformanceRating'] * 0.3 +
            df['JobSatisfaction'] * 0.15 +
            df['JobInvolvement'] * 0.15 +
            df['EnvironmentSatisfaction'] * 0.1 +
            df['WorkLifeBalance'] * 0.1 +
            (df['PercentSalaryHike'] / df['PercentSalaryHike'].max()) * 4 * 0.1 +
            (df['YearsInCurrentRole'] / max(df['YearsInCurrentRole'].max(), 1)) * 4 * 0.1
        )
        df_sorted = df.nlargest(50, 'performance_score')

        leaderboard = []
        for rank, (_, row) in enumerate(df_sorted.iterrows(), 1):
            leaderboard.append({
                "rank": rank,
                "employee_number": int(row['EmployeeNumber']),
                "age": int(row['Age']),
                "gender": row['Gender'],
                "department": row['Department'],
                "job_role": row['JobRole'],
                "job_level": int(row['JobLevel']),
                "monthly_income": int(row['MonthlyIncome']),
                "performance_score": round(float(row['performance_score']), 2),
                "performance_rating": int(row['PerformanceRating']),
                "job_satisfaction": int(row['JobSatisfaction']),
                "years_at_company": int(row['YearsAtCompany']),
            })
        return leaderboard

    def _human_readable_feature(self, feature):
        mapping = {
            'Age': 'Employee Age',
            'DailyRate': 'Daily Pay Rate',
            'DistanceFromHome': 'Distance from Home',
            'Education': 'Education Level',
            'EnvironmentSatisfaction': 'Workplace Satisfaction',
            'HourlyRate': 'Hourly Pay Rate',
            'JobInvolvement': 'Job Involvement',
            'JobLevel': 'Job Seniority Level',
            'JobSatisfaction': 'Job Satisfaction',
            'MonthlyIncome': 'Monthly Income',
            'MonthlyRate': 'Monthly Rate',
            'NumCompaniesWorked': 'Previous Companies',
            'PercentSalaryHike': 'Salary Increase %',
            'PerformanceRating': 'Performance Rating',
            'RelationshipSatisfaction': 'Relationship Satisfaction',
            'StockOptionLevel': 'Stock Options',
            'TotalWorkingYears': 'Total Work Experience',
            'TrainingTimesLastYear': 'Training Sessions',
            'WorkLifeBalance': 'Work-Life Balance',
            'YearsAtCompany': 'Company Tenure',
            'YearsInCurrentRole': 'Time in Current Role',
            'YearsSinceLastPromotion': 'Time Since Promotion',
            'YearsWithCurrManager': 'Time with Manager',
            'Tenure_Ratio': 'Tenure Ratio',
            'Promotion_Velocity': 'Promotion Speed',
            'Role_Stability': 'Role Stability',
            'Manager_Tenure_Ratio': 'Manager Relationship Duration',
            'Career_Growth_Rate': 'Career Growth Speed',
            'Income_Per_Year': 'Income per Year of Experience',
            'Satisfaction_Index': 'Overall Satisfaction Score',
            'OverTime_Encoded': 'Works Overtime',
            'BusinessTravel_Encoded': 'Business Travel Frequency',
            'Department_Encoded': 'Department',
            'Gender_Encoded': 'Gender',
            'MaritalStatus_Encoded': 'Marital Status',
            'JobRole_Encoded': 'Job Role',
            'EducationField_Encoded': 'Education Field',
        }
        return mapping.get(feature, feature.replace('_', ' ').title())


# Singleton
ml_engine = HRAnalyticsML()
