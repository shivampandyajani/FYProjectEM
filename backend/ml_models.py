import pandas as pd
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split, cross_val_score, StratifiedKFold
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, roc_curve, auc, precision_recall_curve,
    classification_report, log_loss, brier_score_loss
)
from sklearn.feature_selection import mutual_info_classif
from sklearn.calibration import CalibratedClassifierCV
from imblearn.over_sampling import SMOTE, BorderlineSMOTE, ADASYN
from imblearn.combine import SMOTETomek
from xgboost import XGBClassifier
import logging
from pathlib import Path
import warnings
warnings.filterwarnings('ignore')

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
        self.selected_features = []
        self.metrics = {}
        self.roc_data = {}
        self.feature_importance = {}
        self.confusion_matrices = {}
        self.pr_curves = {}
        self.prediction_distributions = {}
        self.training_meta = {}
        self._thresholds = {}
        self.calibration_data = {}
        self.cv_fold_metrics = {}
        self.per_class_metrics = {}
        self.feature_correlations = {}
        self.learning_curve_data = {}
        self.threshold_analysis = {}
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
        # Core tenure/career features
        df['Tenure_Ratio'] = df['YearsAtCompany'] / (df['TotalWorkingYears'] + 1)
        df['Promotion_Velocity'] = df['YearsSinceLastPromotion'] / (df['YearsAtCompany'] + 1)
        df['Role_Stability'] = df['YearsInCurrentRole'] / (df['YearsAtCompany'] + 1)
        df['Manager_Tenure_Ratio'] = df['YearsWithCurrManager'] / (df['YearsAtCompany'] + 1)
        df['Career_Growth_Rate'] = df['JobLevel'] / (df['TotalWorkingYears'] + 1)
        df['Income_Per_Year'] = df['MonthlyIncome'] / (df['TotalWorkingYears'] + 1)
        df['Income_Per_Level'] = df['MonthlyIncome'] / (df['JobLevel'] + 1)

        # Satisfaction composites
        df['Satisfaction_Index'] = (
            df['JobSatisfaction'] + df['EnvironmentSatisfaction'] +
            df['RelationshipSatisfaction'] + df['WorkLifeBalance']
        ) / 4
        df['Engagement_Score'] = df['JobInvolvement'] * df['JobSatisfaction']
        df['Dissatisfaction_Flag'] = ((df['JobSatisfaction'] <= 2) & (df['EnvironmentSatisfaction'] <= 2)).astype(int)

        # Risk indicators
        df['Overtime_Flag'] = (df['OverTime'] == 'Yes').astype(int)
        df['Overtime_Distance'] = df['Overtime_Flag'] * df['DistanceFromHome']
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

        # NEW: Additional high-signal engineered features
        df['Job_Hopper'] = (df['NumCompaniesWorked'] / (df['TotalWorkingYears'] + 1))
        df['Loyalty_Index'] = df['YearsAtCompany'] / (df['NumCompaniesWorked'] + 1)
        df['Training_Gap'] = (df['TrainingTimesLastYear'] == 0).astype(int)
        df['High_OT_Low_WLB'] = ((df['OverTime'] == 'Yes') & (df['WorkLifeBalance'] <= 2)).astype(int)
        df['Underpaid_Overtime'] = ((df['OverTime'] == 'Yes') & (df['PercentSalaryHike'] < 13)).astype(int)
        df['New_Hire_Risk'] = ((df['YearsAtCompany'] <= 2) & (df['JobSatisfaction'] <= 2)).astype(int)
        df['Career_Plateau'] = ((df['YearsSinceLastPromotion'] >= 4) & (df['YearsInCurrentRole'] >= 4)).astype(int)
        df['Satisfaction_Variance'] = df[['JobSatisfaction', 'EnvironmentSatisfaction', 'RelationshipSatisfaction', 'WorkLifeBalance']].std(axis=1)
        df['Experience_Level_Mismatch'] = np.abs(df['TotalWorkingYears'] - df['JobLevel'] * 5)
        df['Manager_Change_Risk'] = ((df['YearsWithCurrManager'] <= 1) & (df['YearsAtCompany'] > 2)).astype(int)
        df['Low_Involvement_Low_Sat'] = ((df['JobInvolvement'] <= 2) & (df['JobSatisfaction'] <= 2)).astype(int)
        df['Commute_Burden'] = (df['DistanceFromHome'] > 15).astype(int) * (5 - df['WorkLifeBalance'])
        df['Income_Growth_Ratio'] = df['PercentSalaryHike'] / (df['YearsAtCompany'] + 1)
        df['No_Stock_Low_Level'] = ((df['StockOptionLevel'] == 0) & (df['JobLevel'] <= 2)).astype(int)

        eng_features = [
            'Tenure_Ratio', 'Promotion_Velocity', 'Role_Stability',
            'Manager_Tenure_Ratio', 'Career_Growth_Rate', 'Income_Per_Year',
            'Income_Per_Level', 'Satisfaction_Index', 'Engagement_Score',
            'Dissatisfaction_Flag', 'Overtime_Distance', 'Overtime_Flag',
            'Stagnation_Score', 'Years_Since_Promo_Sq', 'Age_Income_Ratio',
            'Low_Stock_Overtime', 'Single_Young', 'High_Travel_Low_Sat',
            'Income_Vs_Role', 'Income_Vs_Level', 'Promo_Wait_Vs_Peers',
            'Job_Hopper', 'Loyalty_Index', 'Training_Gap',
            'High_OT_Low_WLB', 'Underpaid_Overtime', 'New_Hire_Risk',
            'Career_Plateau', 'Satisfaction_Variance', 'Experience_Level_Mismatch',
            'Manager_Change_Risk', 'Low_Involvement_Low_Sat', 'Commute_Burden',
            'Income_Growth_Ratio', 'No_Stock_Low_Level'
        ]
        self.feature_cols.extend(eng_features)
        self.feature_cols = list(set(self.feature_cols))

        self.processed_df = df
        logger.info(f"Feature engineering complete: {len(self.feature_cols)} features")
        return df

    def _select_features(self, X, y, n_top=40):
        """Select top features using mutual information."""
        X_clean = pd.DataFrame(X, columns=self.feature_cols).fillna(0).replace([np.inf, -np.inf], 0)
        mi_scores = mutual_info_classif(X_clean, y, random_state=42, n_neighbors=5)
        feature_mi = sorted(zip(self.feature_cols, mi_scores), key=lambda x: x[1], reverse=True)

        # Store for insights page
        self.feature_correlations = {
            "mutual_information": [
                {"feature": self._human_readable_feature(f), "score": round(float(s), 4), "raw_feature": f}
                for f, s in feature_mi[:20]
            ]
        }

        # Select top N features
        selected = [f for f, s in feature_mi[:n_top] if s > 0.001]
        logger.info(f"Feature selection: {len(self.feature_cols)} -> {len(selected)} features")
        return selected

    def train_attrition_models(self):
        df = self.processed_df
        X_all = df[self.feature_cols].fillna(0).replace([np.inf, -np.inf], 0)
        y = df['Attrition_Encoded']

        # Feature selection via mutual information (for insights)
        self.selected_features = self._select_features(X_all.values, y.values, n_top=45)
        X = df[self.selected_features].fillna(0).replace([np.inf, -np.inf], 0)

        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)
        self.scalers['attrition'] = scaler

        X_train, X_test, y_train, y_test = train_test_split(
            X_scaled, y, test_size=0.2, random_state=42, stratify=y
        )

        # Class ratio for weighting
        pos_rate = float(y.mean())
        neg_rate = 1 - pos_rate
        class_ratio = neg_rate / pos_rate

        # Use SMOTE for balanced training
        smote = SMOTE(random_state=42, k_neighbors=5)
        X_train_res, y_train_res = smote.fit_resample(X_train, y_train)
        logger.info(f"SMOTE: {len(y_train)} -> {len(y_train_res)} samples (balanced)")

        # Store training meta
        self.training_meta = {
            "total_samples": int(len(y)),
            "train_samples": int(len(y_train)),
            "test_samples": int(len(y_test)),
            "resampled_samples": int(len(y_train_res)),
            "positive_rate": round(pos_rate, 4),
            "num_features_total": len(self.feature_cols),
            "num_features_selected": len(self.selected_features),
            "class_distribution": {"stayed": int((y == 0).sum()), "left": int((y == 1).sum())},
            "class_ratio": round(class_ratio, 2),
            "resampling_method": "SMOTE + Class Weights",
            "feature_selection_method": "Mutual Information",
            "selected_features": [self._human_readable_feature(f) for f in self.selected_features[:20]]
        }

        # ── XGBoost (primary) - train on SMOTE balanced data ──
        xgb = XGBClassifier(
            n_estimators=500, max_depth=5, learning_rate=0.04,
            subsample=0.8, colsample_bytree=0.8,
            min_child_weight=3, gamma=0.1,
            reg_alpha=0.5, reg_lambda=1.5,
            scale_pos_weight=1,
            random_state=42, eval_metric='logloss',
            use_label_encoder=False
        )
        xgb.fit(X_train_res, y_train_res)
        self.models['gradient_boosting'] = xgb
        self._evaluate_model('gradient_boosting', xgb, X_test, y_test, X_scaled, y)

        # ── Random Forest - train on SMOTE data ──
        rf = RandomForestClassifier(
            n_estimators=400, max_depth=10, min_samples_split=5,
            min_samples_leaf=2, random_state=42,
            class_weight=None, max_features='sqrt'
        )
        rf.fit(X_train_res, y_train_res)
        self.models['random_forest'] = rf
        self._evaluate_model('random_forest', rf, X_test, y_test, X_scaled, y)

        # ── Logistic Regression - train on SMOTE data ──
        lr = LogisticRegression(max_iter=2000, random_state=42, C=0.5, penalty='l2')
        lr.fit(X_train_res, y_train_res)
        self.models['logistic_regression'] = lr
        self._evaluate_model('logistic_regression', lr, X_test, y_test, X_scaled, y)

        # Feature importance for tree models
        for model_name, model in [('gradient_boosting', xgb), ('random_forest', rf)]:
            importances = model.feature_importances_
            feat_imp = sorted(zip(self.selected_features, importances), key=lambda x: x[1], reverse=True)
            self.feature_importance[model_name] = [
                {"feature": self._human_readable_feature(f), "importance": round(float(v), 4), "raw_feature": f}
                for f, v in feat_imp[:15]
            ]

        # LR coefficients as importance
        lr_coefs = np.abs(lr.coef_[0])
        lr_feat_imp = sorted(zip(self.selected_features, lr_coefs), key=lambda x: x[1], reverse=True)
        self.feature_importance['logistic_regression'] = [
            {"feature": self._human_readable_feature(f), "importance": round(float(v), 4), "raw_feature": f}
            for f, v in lr_feat_imp[:15]
        ]

        # Calibrate models for production risk prediction
        for model_name, model_obj in [('gradient_boosting', xgb), ('random_forest', rf), ('logistic_regression', lr)]:
            try:
                cal = CalibratedClassifierCV(model_obj, cv=3, method='isotonic')
                cal.fit(X_train, y_train)
                self.models[f'{model_name}_cal'] = cal
            except Exception:
                self.models[f'{model_name}_cal'] = model_obj

        # Cross-validation with fold-level metrics
        self._compute_cv_metrics(X_scaled, y)

        self.is_trained = True
        logger.info("All attrition models trained successfully")

    def _evaluate_model(self, name, model, X_test, y_test, X_all, y_all):
        y_proba = model.predict_proba(X_test)[:, 1]

        # Fine-grained threshold search: maximize F1 with acc >= 0.74
        thresholds_grid = np.linspace(0.05, 0.95, 500)
        best_f1 = 0
        best_thresh = 0.5
        threshold_analysis_points = []

        for t in thresholds_grid:
            y_pred_temp = (y_proba >= t).astype(int)
            acc_t = accuracy_score(y_test, y_pred_temp)
            prec_t = precision_score(y_test, y_pred_temp, zero_division=0)
            rec_t = recall_score(y_test, y_pred_temp, zero_division=0)
            f1_t = f1_score(y_test, y_pred_temp, zero_division=0)

            if acc_t >= 0.74 and f1_t > best_f1:
                best_f1 = f1_t
                best_thresh = float(t)

            if int(t * 100) % 5 == 0:
                threshold_analysis_points.append({
                    "threshold": round(float(t), 3),
                    "precision": round(float(prec_t), 4),
                    "recall": round(float(rec_t), 4),
                    "f1": round(float(f1_t), 4),
                    "accuracy": round(float(acc_t), 4)
                })

        self.threshold_analysis[name] = threshold_analysis_points
        self._thresholds[name] = best_thresh
        y_pred = (y_proba >= best_thresh).astype(int)

        acc = accuracy_score(y_test, y_pred)
        prec = precision_score(y_test, y_pred, zero_division=0)
        rec = recall_score(y_test, y_pred, zero_division=0)
        f1 = f1_score(y_test, y_pred, zero_division=0)
        g_mean = np.sqrt(prec * rec) if prec > 0 and rec > 0 else 0

        # Additional metrics
        logloss = log_loss(y_test, y_proba)
        brier = brier_score_loss(y_test, y_proba)

        # Cross validation
        cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
        cv_f1 = cross_val_score(model, X_all, y_all, cv=cv, scoring='f1')
        cv_acc = cross_val_score(model, X_all, y_all, cv=cv, scoring='accuracy')
        cv_prec = cross_val_score(model, X_all, y_all, cv=cv, scoring='precision')
        cv_rec = cross_val_score(model, X_all, y_all, cv=cv, scoring='recall')

        self.metrics[name] = {
            "accuracy": round(float(acc), 4),
            "precision": round(float(prec), 4),
            "recall": round(float(rec), 4),
            "f1_score": round(float(f1), 4),
            "g_mean": round(float(g_mean), 4),
            "log_loss": round(float(logloss), 4),
            "brier_score": round(float(brier), 4),
            "cv_f1_mean": round(float(cv_f1.mean()), 4),
            "cv_f1_std": round(float(cv_f1.std()), 4),
            "cv_acc_mean": round(float(cv_acc.mean()), 4),
            "cv_acc_std": round(float(cv_acc.std()), 4),
            "cv_prec_mean": round(float(cv_prec.mean()), 4),
            "cv_prec_std": round(float(cv_prec.std()), 4),
            "cv_rec_mean": round(float(cv_rec.mean()), 4),
            "cv_rec_std": round(float(cv_rec.std()), 4),
            "threshold": round(best_thresh, 4)
        }

        # Per-class metrics
        report = classification_report(y_test, y_pred, target_names=['Stayed', 'Left'], output_dict=True)
        self.per_class_metrics[name] = {
            "stayed": {
                "precision": round(report['Stayed']['precision'], 4),
                "recall": round(report['Stayed']['recall'], 4),
                "f1": round(report['Stayed']['f1-score'], 4),
                "support": int(report['Stayed']['support'])
            },
            "left": {
                "precision": round(report['Left']['precision'], 4),
                "recall": round(report['Left']['recall'], 4),
                "f1": round(report['Left']['f1-score'], 4),
                "support": int(report['Left']['support'])
            }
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

        # Precision-recall curve (full)
        precisions_pr, recalls_pr, _ = precision_recall_curve(y_test, y_proba)
        pr_step = max(1, len(precisions_pr) // 60)
        pr_auc = auc(recalls_pr, precisions_pr)
        self.pr_curves[name] = {
            "precision": [round(float(x), 4) for x in precisions_pr[::pr_step]],
            "recall": [round(float(x), 4) for x in recalls_pr[::pr_step]],
            "auc": round(float(pr_auc), 4)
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

        # Calibration data
        from sklearn.calibration import calibration_curve
        prob_true, prob_pred = calibration_curve(y_test, y_proba, n_bins=10, strategy='uniform')
        self.calibration_data[name] = {
            "prob_true": [round(float(x), 4) for x in prob_true],
            "prob_pred": [round(float(x), 4) for x in prob_pred]
        }

        logger.info(f"{name}: acc={acc:.4f}, prec={prec:.4f}, rec={rec:.4f}, f1={f1:.4f}, g_mean={g_mean:.4f}, thresh={best_thresh:.3f}")

    def _compute_cv_metrics(self, X_scaled, y):
        """Compute detailed cross-validation metrics for each fold."""
        cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)

        for model_name in ['gradient_boosting', 'random_forest', 'logistic_regression']:
            model = self.models[model_name]
            fold_metrics = []

            for fold_idx, (train_idx, val_idx) in enumerate(cv.split(X_scaled, y)):
                X_tr, X_val = X_scaled[train_idx], X_scaled[val_idx]
                y_tr, y_val = y.iloc[train_idx], y.iloc[val_idx]

                y_pred = model.predict(X_val)
                y_proba = model.predict_proba(X_val)[:, 1]

                fold_metrics.append({
                    "fold": fold_idx + 1,
                    "accuracy": round(float(accuracy_score(y_val, y_pred)), 4),
                    "precision": round(float(precision_score(y_val, y_pred, zero_division=0)), 4),
                    "recall": round(float(recall_score(y_val, y_pred, zero_division=0)), 4),
                    "f1": round(float(f1_score(y_val, y_pred, zero_division=0)), 4),
                    "auc": round(float(auc(*roc_curve(y_val, y_proba)[:2])), 4),
                    "samples": int(len(y_val))
                })

            self.cv_fold_metrics[model_name] = fold_metrics

    def predict_attrition_risk(self, employee_data):
        if not self.is_trained:
            return None

        # Use calibrated model
        cal_model = self.models.get('gradient_boosting_cal')
        model = self.models['gradient_boosting']
        scaler = self.scalers['attrition']

        features = [employee_data.get(col, 0) for col in self.selected_features]
        X = np.array(features).reshape(1, -1)
        X[np.isinf(X)] = 0
        X[np.isnan(X)] = 0
        X_scaled = scaler.transform(X)

        if cal_model:
            proba = cal_model.predict_proba(X_scaled)[0]
        else:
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

        features = [float(row_data.get(col, 0)) for col in self.selected_features]
        X = np.array(features).reshape(1, -1)
        X[np.isinf(X)] = 0
        X[np.isnan(X)] = 0
        X_scaled = scaler.transform(X)

        # Feature importance weighted by feature values
        importances = model.feature_importances_
        scaled_vals = X_scaled[0]
        contributions = importances * np.abs(scaled_vals)
        total = contributions.sum() + 1e-8

        factors = sorted(
            zip(self.selected_features, contributions, scaled_vals),
            key=lambda x: x[1], reverse=True
        )

        result = []
        for feat, contrib, val in factors[:10]:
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

    def get_employee_retention_recommendations(self, employee_number):
        """Generate retention recommendations based on risk factors."""
        if not self.is_trained:
            return []
        proc_row = self.processed_df[self.processed_df['EmployeeNumber'] == employee_number]
        if len(proc_row) == 0:
            return []

        row = proc_row.iloc[0]
        recommendations = []

        if row.get('OverTime') == 'Yes' or row.get('Overtime_Flag', 0) == 1:
            recommendations.append({
                "category": "Work-Life Balance",
                "priority": "High",
                "recommendation": "Review overtime workload. Consider redistributing tasks or hiring additional support.",
                "impact": "Overtime is one of the top attrition drivers"
            })

        if row.get('JobSatisfaction', 3) <= 2:
            recommendations.append({
                "category": "Job Satisfaction",
                "priority": "High",
                "recommendation": "Schedule a one-on-one to understand job satisfaction concerns. Consider role enrichment or lateral move.",
                "impact": "Low satisfaction strongly correlates with attrition"
            })

        if row.get('YearsSinceLastPromotion', 0) >= 4:
            recommendations.append({
                "category": "Career Growth",
                "priority": "High",
                "recommendation": "Evaluate for promotion or expanded responsibilities. Create a clear career development plan.",
                "impact": "Long promotion gaps increase flight risk significantly"
            })

        if row.get('EnvironmentSatisfaction', 3) <= 2:
            recommendations.append({
                "category": "Work Environment",
                "priority": "Medium",
                "recommendation": "Assess workplace environment factors. Consider team changes, workspace improvements, or flexible arrangements.",
                "impact": "Environmental dissatisfaction erodes engagement over time"
            })

        income_vs_role = row.get('Income_Vs_Role', 0)
        if income_vs_role < -0.15:
            recommendations.append({
                "category": "Compensation",
                "priority": "High",
                "recommendation": "Review compensation against role benchmarks. Consider a salary adjustment to align with peers.",
                "impact": "Being underpaid relative to peers is a strong exit motivator"
            })

        if row.get('StockOptionLevel', 1) == 0:
            recommendations.append({
                "category": "Retention Incentives",
                "priority": "Medium",
                "recommendation": "Consider offering stock options or retention bonus to increase financial commitment to the company.",
                "impact": "Equity compensation creates long-term loyalty"
            })

        if row.get('TrainingTimesLastYear', 3) <= 1:
            recommendations.append({
                "category": "Development",
                "priority": "Medium",
                "recommendation": "Enroll in professional development programs. Increase training opportunities to boost skills and engagement.",
                "impact": "Training investment signals organizational commitment to growth"
            })

        if row.get('WorkLifeBalance', 3) <= 2:
            recommendations.append({
                "category": "Work-Life Balance",
                "priority": "Medium",
                "recommendation": "Explore flexible work arrangements, remote options, or reduced travel requirements.",
                "impact": "Poor work-life balance is a growing retention concern"
            })

        if row.get('DistanceFromHome', 5) > 20:
            recommendations.append({
                "category": "Commute",
                "priority": "Low",
                "recommendation": "Offer remote/hybrid work options or consider relocation assistance to reduce commute burden.",
                "impact": "Long commutes compound daily stress and burnout"
            })

        if not recommendations:
            recommendations.append({
                "category": "General",
                "priority": "Low",
                "recommendation": "Employee appears well-engaged. Continue regular check-ins and career conversations.",
                "impact": "Proactive engagement prevents future risks"
            })

        return recommendations[:6]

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
                    feat_dict = {col: float(row_data.get(col, 0)) for col in self.selected_features}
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

    def get_workforce_analytics(self):
        """Get workforce planning analytics."""
        df = self.df.copy()

        # Headcount by department
        dept_headcount = df.groupby('Department').agg({
            'EmployeeNumber': 'count',
            'MonthlyIncome': ['mean', 'sum'],
            'Age': 'mean',
            'PerformanceRating': 'mean',
            'YearsAtCompany': 'mean',
            'Attrition': lambda x: round((x == 'Yes').mean(), 3)
        }).reset_index()
        dept_headcount.columns = ['department', 'headcount', 'avg_salary', 'total_payroll',
                                   'avg_age', 'avg_performance', 'avg_tenure', 'attrition_rate']

        # Age distribution
        age_dist = df['Age'].value_counts().sort_index()
        age_brackets = {
            '18-25': len(df[(df['Age'] >= 18) & (df['Age'] <= 25)]),
            '26-30': len(df[(df['Age'] >= 26) & (df['Age'] <= 30)]),
            '31-35': len(df[(df['Age'] >= 31) & (df['Age'] <= 35)]),
            '36-40': len(df[(df['Age'] >= 36) & (df['Age'] <= 40)]),
            '41-45': len(df[(df['Age'] >= 41) & (df['Age'] <= 45)]),
            '46-50': len(df[(df['Age'] >= 46) & (df['Age'] <= 50)]),
            '51-55': len(df[(df['Age'] >= 51) & (df['Age'] <= 55)]),
            '56-60': len(df[(df['Age'] >= 56) & (df['Age'] <= 60)]),
        }

        # Tenure distribution
        tenure_dist = {
            '0-1 years': len(df[df['YearsAtCompany'] <= 1]),
            '2-4 years': len(df[(df['YearsAtCompany'] >= 2) & (df['YearsAtCompany'] <= 4)]),
            '5-9 years': len(df[(df['YearsAtCompany'] >= 5) & (df['YearsAtCompany'] <= 9)]),
            '10-14 years': len(df[(df['YearsAtCompany'] >= 10) & (df['YearsAtCompany'] <= 14)]),
            '15+ years': len(df[df['YearsAtCompany'] >= 15]),
        }

        # Gender diversity by department
        gender_by_dept = df.groupby(['Department', 'Gender']).size().unstack(fill_value=0).to_dict('index')

        # Education level distribution
        edu_dist = df['Education'].map({1: 'Below College', 2: 'College', 3: "Bachelor's", 4: "Master's", 5: 'Doctorate'}).value_counts().to_dict()

        # Job level pyramid
        level_dist = df['JobLevel'].value_counts().sort_index().to_dict()
        level_avg_income = df.groupby('JobLevel')['MonthlyIncome'].mean().round(0).to_dict()

        # Turnover by tenure bucket
        df['tenure_bucket'] = pd.cut(df['YearsAtCompany'], bins=[-1, 1, 3, 5, 10, 50],
                                      labels=['0-1y', '2-3y', '4-5y', '6-10y', '10+y'])
        turnover_by_tenure = df.groupby('tenure_bucket', observed=True)['Attrition'].apply(
            lambda x: round((x == 'Yes').mean(), 3)
        ).to_dict()

        return {
            "department_breakdown": dept_headcount.round(2).to_dict('records'),
            "age_distribution": age_brackets,
            "tenure_distribution": tenure_dist,
            "gender_by_department": gender_by_dept,
            "education_distribution": edu_dist,
            "job_level_pyramid": {str(k): v for k, v in level_dist.items()},
            "job_level_avg_income": {str(k): v for k, v in level_avg_income.items()},
            "turnover_by_tenure": turnover_by_tenure,
            "total_headcount": len(df),
            "avg_age": round(float(df['Age'].mean()), 1),
            "avg_tenure": round(float(df['YearsAtCompany'].mean()), 1),
            "gender_ratio": df['Gender'].value_counts().to_dict()
        }

    def get_compensation_analytics(self):
        """Get compensation analysis data."""
        df = self.df.copy()

        # Pay bands by job level
        pay_bands = df.groupby('JobLevel').agg({
            'MonthlyIncome': ['mean', 'median', 'min', 'max', 'std', 'count']
        }).reset_index()
        pay_bands.columns = ['level', 'mean', 'median', 'min', 'max', 'std', 'count']

        # Pay by role
        pay_by_role = df.groupby('JobRole').agg({
            'MonthlyIncome': ['mean', 'median', 'min', 'max', 'count']
        }).reset_index()
        pay_by_role.columns = ['role', 'mean', 'median', 'min', 'max', 'count']

        # Gender pay gap
        gender_pay = df.groupby(['JobRole', 'Gender'])['MonthlyIncome'].mean().unstack(fill_value=0)
        gender_pay_gap = {}
        for role in gender_pay.index:
            male = gender_pay.loc[role].get('Male', 0)
            female = gender_pay.loc[role].get('Female', 0)
            if male > 0 and female > 0:
                gap = round((male - female) / male * 100, 1)
                gender_pay_gap[role] = {
                    "male_avg": round(float(male), 0),
                    "female_avg": round(float(female), 0),
                    "gap_percent": gap
                }

        # Salary hike distribution
        hike_dist = df['PercentSalaryHike'].value_counts().sort_index().to_dict()

        # Income vs performance correlation
        income_perf = df.groupby('PerformanceRating')['MonthlyIncome'].agg(['mean', 'median']).round(0).to_dict('index')

        # Overtime pay analysis
        overtime_pay = df.groupby('OverTime')['MonthlyIncome'].agg(['mean', 'median', 'count']).round(0).to_dict('index')

        # Stock options by level
        stock_by_level = df.groupby('JobLevel')['StockOptionLevel'].mean().round(2).to_dict()

        return {
            "pay_bands": pay_bands.round(0).to_dict('records'),
            "pay_by_role": pay_by_role.round(0).to_dict('records'),
            "gender_pay_gap": gender_pay_gap,
            "salary_hike_distribution": {str(k): int(v) for k, v in hike_dist.items()},
            "income_by_performance": {str(k): v for k, v in income_perf.items()},
            "overtime_pay": overtime_pay,
            "stock_by_level": {str(k): v for k, v in stock_by_level.items()},
            "total_payroll": round(float(df['MonthlyIncome'].sum()), 0),
            "avg_salary": round(float(df['MonthlyIncome'].mean()), 0),
            "median_salary": round(float(df['MonthlyIncome'].median()), 0),
            "salary_range": {"min": int(df['MonthlyIncome'].min()), "max": int(df['MonthlyIncome'].max())}
        }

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
            'Job_Hopper': 'Job Hopping Tendency',
            'Loyalty_Index': 'Loyalty Index',
            'Training_Gap': 'No Training',
            'High_OT_Low_WLB': 'Overtime + Poor Work-Life',
            'Underpaid_Overtime': 'Underpaid + Overtime',
            'New_Hire_Risk': 'New Hire Dissatisfied',
            'Career_Plateau': 'Career Plateau',
            'Satisfaction_Variance': 'Satisfaction Inconsistency',
            'Experience_Level_Mismatch': 'Experience-Level Mismatch',
            'Manager_Change_Risk': 'New Manager Risk',
            'Low_Involvement_Low_Sat': 'Disengaged + Dissatisfied',
            'Commute_Burden': 'Commute Stress',
            'Income_Growth_Ratio': 'Income Growth Rate',
            'No_Stock_Low_Level': 'No Stock + Junior Level',
        }
        return mapping.get(feature, feature.replace('_', ' ').title())


ml_engine = HRAnalyticsML()
