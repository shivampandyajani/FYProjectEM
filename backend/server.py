from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import json

from ml_models import ml_engine

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

JWT_SECRET = "performl_secret_key_2024_hr_analytics"
JWT_ALGORITHM = "HS256"

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ---- Models ----
class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    token: str
    role: str
    employee_number: Optional[int] = None
    name: str

# ---- Auth Helpers ----
def create_token(data: dict) -> str:
    payload = {**data, "exp": datetime.now(timezone.utc) + timedelta(hours=24)}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return decode_token(credentials.credentials)

async def require_manager(user=Depends(get_current_user)):
    if user.get("role") != "manager":
        raise HTTPException(status_code=403, detail="Manager access required")
    return user

# ---- Startup ----
@app.on_event("startup")
async def startup():
    logger.info("Starting PerforML Analytics Engine...")

    # Train ML models
    ml_engine.load_data()
    ml_engine.preprocess()
    ml_engine.train_attrition_models()
    logger.info("ML models trained successfully")

    # Seed users into DB
    # Always ensure manager account exists
    mgr_exists = await db.users.count_documents({"username": "admin"})
    if mgr_exists == 0:
        pw_hash = bcrypt.hashpw("admin123".encode(), bcrypt.gensalt()).decode()
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "username": "admin",
            "password_hash": pw_hash,
            "role": "manager",
            "name": "HR Manager",
            "employee_number": None
        })
        logger.info("Manager account seeded")

    existing_emp_users = await db.users.count_documents({"role": "employee"})
    if existing_emp_users == 0:
        logger.info("Seeding employee accounts...")
        # Employee accounts from dataset
        employees = ml_engine.get_all_employees()
        emp_pw_hash = bcrypt.hashpw("emp123".encode(), bcrypt.gensalt()).decode()
        user_docs = []
        for emp in employees:
            user_docs.append({
                "id": str(uuid.uuid4()),
                "username": str(emp['employee_number']),
                "password_hash": emp_pw_hash,
                "role": "employee",
                "name": f"Employee #{emp['employee_number']}",
                "employee_number": emp['employee_number']
            })
        if user_docs:
            await db.users.insert_many(user_docs)
        logger.info(f"Seeded {len(user_docs) + 1} user accounts")

    # Cache employee data
    emp_count = await db.employees.count_documents({})
    if emp_count == 0:
        employees = ml_engine.get_all_employees()
        if employees:
            await db.employees.insert_many(employees)
            logger.info(f"Cached {len(employees)} employees in DB")

    logger.info("PerforML startup complete")

# ---- Auth Routes ----
@api_router.post("/auth/login")
async def login(req: LoginRequest):
    user = await db.users.find_one({"username": req.username}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not bcrypt.checkpw(req.password.encode(), user['password_hash'].encode()):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_token({
        "user_id": user['id'],
        "role": user['role'],
        "username": user['username'],
        "employee_number": user.get('employee_number')
    })

    return {
        "token": token,
        "role": user['role'],
        "employee_number": user.get('employee_number'),
        "name": user['name']
    }

@api_router.get("/auth/me")
async def get_me(user=Depends(get_current_user)):
    db_user = await db.users.find_one({"id": user['user_id']}, {"_id": 0, "password_hash": 0})
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    return db_user

# ---- Dashboard Routes (Manager) ----
@api_router.get("/dashboard/overview")
async def dashboard_overview(user=Depends(require_manager)):
    return ml_engine.get_overview_kpis()

@api_router.get("/dashboard/demographics")
async def dashboard_demographics(user=Depends(require_manager)):
    return ml_engine.get_demographics()

@api_router.get("/dashboard/time-series")
async def dashboard_time_series(user=Depends(require_manager)):
    return ml_engine.get_time_series_analysis()

@api_router.get("/dashboard/performance")
async def dashboard_performance(user=Depends(require_manager)):
    df = ml_engine.df
    perf_dist = df['PerformanceRating'].value_counts().sort_index().to_dict()
    satisfaction_by_dept = df.groupby('Department').agg({
        'JobSatisfaction': 'mean',
        'EnvironmentSatisfaction': 'mean',
        'WorkLifeBalance': 'mean',
        'PerformanceRating': 'mean'
    }).round(2).to_dict('index')

    income_by_role = df.groupby('JobRole')['MonthlyIncome'].agg(['mean', 'min', 'max']).round(0).to_dict('index')
    hike_by_perf = df.groupby('PerformanceRating')['PercentSalaryHike'].mean().round(2).to_dict()

    overtime_impact = df.groupby('OverTime').agg({
        'PerformanceRating': 'mean',
        'JobSatisfaction': 'mean',
        'WorkLifeBalance': 'mean',
        'Attrition': lambda x: round((x == 'Yes').mean(), 3)
    }).round(2).to_dict('index')

    return {
        "performance_distribution": {str(k): int(v) for k, v in perf_dist.items()},
        "satisfaction_by_department": satisfaction_by_dept,
        "income_by_role": income_by_role,
        "hike_by_performance": {str(k): v for k, v in hike_by_perf.items()},
        "overtime_impact": overtime_impact
    }

@api_router.get("/dashboard/attrition")
async def dashboard_attrition(user=Depends(require_manager)):
    df = ml_engine.df

    attrition_by_age = df.groupby(
        df['Age'].apply(lambda x: '18-25' if x <= 25 else '26-35' if x <= 35 else '36-45' if x <= 45 else '46-55' if x <= 55 else '56+')
    )['Attrition'].apply(lambda x: round((x == 'Yes').mean(), 3)).to_dict()

    attrition_by_overtime = df.groupby('OverTime')['Attrition'].apply(
        lambda x: round((x == 'Yes').mean(), 3)
    ).to_dict()

    attrition_by_travel = df.groupby('BusinessTravel')['Attrition'].apply(
        lambda x: round((x == 'Yes').mean(), 3)
    ).to_dict()

    attrition_by_satisfaction = df.groupby('JobSatisfaction')['Attrition'].apply(
        lambda x: round((x == 'Yes').mean(), 3)
    ).to_dict()
    attrition_by_satisfaction = {str(k): v for k, v in attrition_by_satisfaction.items()}

    attrition_by_tenure = df.groupby(
        pd.cut(df['YearsAtCompany'], bins=[0, 2, 5, 10, 20, 50], labels=['0-2', '3-5', '6-10', '11-20', '20+'])
    )['Attrition'].apply(lambda x: round((x == 'Yes').mean(), 3)).to_dict()

    # High risk employees
    employees = await db.employees.find(
        {"risk_level": "High"}, {"_id": 0}
    ).sort("risk_score", -1).to_list(20)

    return {
        "attrition_by_age": attrition_by_age,
        "attrition_by_overtime": attrition_by_overtime,
        "attrition_by_travel": attrition_by_travel,
        "attrition_by_satisfaction": attrition_by_satisfaction,
        "attrition_by_tenure": attrition_by_tenure,
        "high_risk_employees": employees
    }

# ---- ML Routes ----
@api_router.get("/ml/insights")
async def ml_insights(user=Depends(get_current_user)):
    return {
        "metrics": ml_engine.metrics,
        "feature_importance": ml_engine.feature_importance,
        "confusion_matrices": ml_engine.confusion_matrices,
        "roc_data": ml_engine.roc_data,
        "pr_curves": ml_engine.pr_curves,
        "prediction_distributions": ml_engine.prediction_distributions,
        "training_meta": ml_engine.training_meta,
        "calibration_data": ml_engine.calibration_data,
        "cv_fold_metrics": ml_engine.cv_fold_metrics,
        "per_class_metrics": ml_engine.per_class_metrics,
        "feature_correlations": ml_engine.feature_correlations,
        "threshold_analysis": ml_engine.threshold_analysis,
    }

# ---- Employee Routes ----
@api_router.get("/employees")
async def get_employees(
    department: Optional[str] = None,
    job_role: Optional[str] = None,
    risk_level: Optional[str] = None,
    search: Optional[str] = None,
    user=Depends(get_current_user)
):
    if user['role'] == 'employee':
        emp = await db.employees.find_one(
            {"employee_number": user['employee_number']}, {"_id": 0}
        )
        return [emp] if emp else []

    query = {}
    if department:
        query['department'] = department
    if job_role:
        query['job_role'] = job_role
    if risk_level:
        query['risk_level'] = risk_level
    if search:
        try:
            emp_num = int(search)
            query['employee_number'] = emp_num
        except ValueError:
            query['$or'] = [
                {"job_role": {"$regex": search, "$options": "i"}},
                {"department": {"$regex": search, "$options": "i"}}
            ]

    employees = await db.employees.find(query, {"_id": 0}).to_list(1000)
    return employees

@api_router.get("/employees/{employee_number}")
async def get_employee(employee_number: int, user=Depends(get_current_user)):
    if user['role'] == 'employee' and user.get('employee_number') != employee_number:
        raise HTTPException(status_code=403, detail="Access denied")

    emp = await db.employees.find_one({"employee_number": employee_number}, {"_id": 0})
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")

    df = ml_engine.df
    emp_data = df[df['EmployeeNumber'] == employee_number]
    if len(emp_data) > 0:
        row = emp_data.iloc[0]
        dept_peers = df[df['Department'] == row['Department']]
        role_peers = df[df['JobRole'] == row['JobRole']]
        level_peers = df[df['JobLevel'] == row['JobLevel']]

        emp['peer_comparison'] = {
            "dept_avg_income": round(float(dept_peers['MonthlyIncome'].mean()), 0),
            "dept_avg_satisfaction": round(float(dept_peers['JobSatisfaction'].mean()), 2),
            "dept_avg_performance": round(float(dept_peers['PerformanceRating'].mean()), 2),
            "role_avg_income": round(float(role_peers['MonthlyIncome'].mean()), 0),
            "role_avg_satisfaction": round(float(role_peers['JobSatisfaction'].mean()), 2),
            "role_avg_performance": round(float(role_peers['PerformanceRating'].mean()), 2),
            "dept_count": int(len(dept_peers)),
            "role_count": int(len(role_peers)),
            "dept_attrition_rate": round(float((dept_peers['Attrition'] == 'Yes').mean()), 3),
            "role_attrition_rate": round(float((role_peers['Attrition'] == 'Yes').mean()), 3),
            "level_avg_income": round(float(level_peers['MonthlyIncome'].mean()), 0),
            "dept_median_income": round(float(dept_peers['MonthlyIncome'].median()), 0),
            "income_percentile": round(float((dept_peers['MonthlyIncome'] < row['MonthlyIncome']).mean() * 100), 1),
            "role_income_percentile": round(float((role_peers['MonthlyIncome'] < row['MonthlyIncome']).mean() * 100), 1),
            "level_income_percentile": round(float((level_peers['MonthlyIncome'] < row['MonthlyIncome']).mean() * 100), 1),
            "dept_avg_tenure": round(float(dept_peers['YearsAtCompany'].mean()), 1),
            "role_avg_tenure": round(float(role_peers['YearsAtCompany'].mean()), 1),
            "dept_avg_age": round(float(dept_peers['Age'].mean()), 1),
            "dept_avg_wlb": round(float(dept_peers['WorkLifeBalance'].mean()), 2),
            "dept_avg_env_sat": round(float(dept_peers['EnvironmentSatisfaction'].mean()), 2),
            "level_count": int(len(level_peers)),
        }

        # Engagement metrics
        emp['engagement_metrics'] = {
            "engagement_score": round(float(row['JobInvolvement'] * row['JobSatisfaction']), 1),
            "satisfaction_index": round(float((row['JobSatisfaction'] + row['EnvironmentSatisfaction'] + row['RelationshipSatisfaction'] + row['WorkLifeBalance']) / 4), 2),
            "dept_avg_engagement": round(float((dept_peers['JobInvolvement'] * dept_peers['JobSatisfaction']).mean()), 1),
            "involvement_level": "High" if row['JobInvolvement'] >= 3 else "Medium" if row['JobInvolvement'] >= 2 else "Low",
            "satisfaction_level": "High" if row['JobSatisfaction'] >= 3 else "Medium" if row['JobSatisfaction'] >= 2 else "Low",
        }

        # Career trajectory
        emp['career_trajectory'] = {
            "years_per_company": round(float(row['TotalWorkingYears'] / max(row['NumCompaniesWorked'], 1)), 1),
            "growth_rate": round(float(row['JobLevel'] / max(row['TotalWorkingYears'], 1)), 2),
            "promotion_frequency": round(float(row['YearsAtCompany'] / max(row['YearsSinceLastPromotion'], 1)), 1) if row['YearsSinceLastPromotion'] > 0 else 0,
            "role_stability_years": int(row['YearsInCurrentRole']),
            "manager_stability_years": int(row['YearsWithCurrManager']),
            "companies_worked": int(row['NumCompaniesWorked']),
            "total_experience": int(row['TotalWorkingYears']),
            "career_stage": "Early" if row['TotalWorkingYears'] <= 5 else "Mid" if row['TotalWorkingYears'] <= 15 else "Senior" if row['TotalWorkingYears'] <= 25 else "Executive",
            "dept_peers_promoted_faster": round(float((dept_peers['YearsSinceLastPromotion'] < row['YearsSinceLastPromotion']).mean() * 100), 1),
        }

        # Compensation analysis
        emp['compensation_analysis'] = {
            "annual_income": int(row['MonthlyIncome'] * 12),
            "daily_rate": int(row['DailyRate']),
            "hourly_rate": int(row['HourlyRate']),
            "total_compensation_rank": round(float((dept_peers['MonthlyIncome'] < row['MonthlyIncome']).mean() * 100), 1),
            "salary_hike_vs_avg": round(float(row['PercentSalaryHike'] - dept_peers['PercentSalaryHike'].mean()), 1),
            "stock_option_level": int(row['StockOptionLevel']),
            "has_stock_options": bool(row['StockOptionLevel'] > 0),
            "pay_equity_ratio": round(float(row['MonthlyIncome'] / max(role_peers['MonthlyIncome'].mean(), 1)), 2),
        }

        # Risk factors
        emp['risk_factors'] = ml_engine.get_employee_risk_factors(employee_number)

        # Retention recommendations
        emp['retention_recommendations'] = ml_engine.get_employee_retention_recommendations(employee_number)

    return emp

@api_router.get("/leaderboard")
async def get_leaderboard(user=Depends(get_current_user)):
    return ml_engine.get_leaderboard()

@api_router.get("/workforce-analytics")
async def workforce_analytics(user=Depends(require_manager)):
    return ml_engine.get_workforce_analytics()

@api_router.get("/compensation-analytics")
async def compensation_analytics(user=Depends(require_manager)):
    return ml_engine.get_compensation_analytics()

@api_router.get("/filters")
async def get_filters(user=Depends(get_current_user)):
    df = ml_engine.df
    return {
        "departments": sorted(df['Department'].unique().tolist()),
        "job_roles": sorted(df['JobRole'].unique().tolist()),
        "risk_levels": ["Low", "Medium", "High"]
    }

# ---- Include Router ----
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

import pandas as pd

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
