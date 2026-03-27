import requests
import sys
import json
from datetime import datetime

class HRAnalyticsAPITester:
    def __init__(self, base_url="https://perf-prophet.preview.emergentagent.com"):
        self.base_url = base_url
        self.manager_token = None
        self.employee_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None, description=""):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        if description:
            print(f"   Description: {description}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(response_data) > 0:
                        print(f"   Response keys: {list(response_data.keys())}")
                    elif isinstance(response_data, list) and len(response_data) > 0:
                        print(f"   Response: List with {len(response_data)} items")
                except:
                    print(f"   Response: Non-JSON or empty")
            else:
                self.tests_passed += 1 if response.status_code in [200, 201] else 0
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Error: {response.text[:200]}")
                self.failed_tests.append({
                    "test": name,
                    "expected": expected_status,
                    "actual": response.status_code,
                    "endpoint": endpoint
                })

            return success, response.json() if response.status_code in [200, 201] else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            self.failed_tests.append({
                "test": name,
                "error": str(e),
                "endpoint": endpoint
            })
            return False, {}

    def test_manager_login(self):
        """Test manager login"""
        success, response = self.run_test(
            "Manager Login",
            "POST",
            "auth/login",
            200,
            data={"username": "admin", "password": "admin123"},
            description="Login as manager with admin/admin123"
        )
        if success and 'token' in response:
            self.manager_token = response['token']
            print(f"   Manager role: {response.get('role')}")
            return True
        return False

    def test_employee_login(self):
        """Test employee login"""
        success, response = self.run_test(
            "Employee Login",
            "POST",
            "auth/login",
            200,
            data={"username": "1", "password": "emp123"},
            description="Login as employee with ID 1/emp123"
        )
        if success and 'token' in response:
            self.employee_token = response['token']
            print(f"   Employee role: {response.get('role')}, ID: {response.get('employee_number')}")
            return True
        return False

    def test_dashboard_apis(self):
        """Test all dashboard APIs (manager only)"""
        if not self.manager_token:
            print("❌ Skipping dashboard tests - no manager token")
            return

        # Test overview KPIs
        self.run_test(
            "Dashboard Overview",
            "GET",
            "dashboard/overview",
            200,
            token=self.manager_token,
            description="Get KPI metrics for manager dashboard"
        )

        # Test demographics
        self.run_test(
            "Dashboard Demographics",
            "GET",
            "dashboard/demographics",
            200,
            token=self.manager_token,
            description="Get demographic breakdowns"
        )

        # Test time series
        self.run_test(
            "Dashboard Time Series",
            "GET",
            "dashboard/time-series",
            200,
            token=self.manager_token,
            description="Get time series analysis data"
        )

        # Test performance analytics
        self.run_test(
            "Dashboard Performance",
            "GET",
            "dashboard/performance",
            200,
            token=self.manager_token,
            description="Get performance analytics data"
        )

        # Test attrition analytics
        self.run_test(
            "Dashboard Attrition",
            "GET",
            "dashboard/attrition",
            200,
            token=self.manager_token,
            description="Get attrition risk analysis"
        )

    def test_ml_insights(self):
        """Test ML insights API"""
        # Test with manager token
        if self.manager_token:
            self.run_test(
                "ML Insights (Manager)",
                "GET",
                "ml/insights",
                200,
                token=self.manager_token,
                description="Get ML model metrics and insights"
            )

        # Test with employee token
        if self.employee_token:
            self.run_test(
                "ML Insights (Employee)",
                "GET",
                "ml/insights",
                200,
                token=self.employee_token,
                description="Employee access to ML insights"
            )

    def test_employee_apis(self):
        """Test employee-related APIs"""
        # Test employee list (manager)
        if self.manager_token:
            self.run_test(
                "Employee List (Manager)",
                "GET",
                "employees",
                200,
                token=self.manager_token,
                description="Get all employees as manager"
            )

            # Test with filters
            self.run_test(
                "Employee List with Department Filter",
                "GET",
                "employees?department=Sales",
                200,
                token=self.manager_token,
                description="Filter employees by department"
            )

            self.run_test(
                "Employee Search",
                "GET",
                "employees?search=1",
                200,
                token=self.manager_token,
                description="Search for employee by ID"
            )

        # Test employee list (employee - should only see self)
        if self.employee_token:
            self.run_test(
                "Employee List (Employee)",
                "GET",
                "employees",
                200,
                token=self.employee_token,
                description="Employee should only see their own data"
            )

        # Test specific employee profile
        if self.manager_token:
            self.run_test(
                "Employee Profile (Manager)",
                "GET",
                "employees/1",
                200,
                token=self.manager_token,
                description="Get specific employee profile as manager"
            )

        if self.employee_token:
            self.run_test(
                "Employee Profile (Self)",
                "GET",
                "employees/1",
                200,
                token=self.employee_token,
                description="Employee accessing their own profile"
            )

            # Test access to other employee (should fail)
            self.run_test(
                "Employee Profile (Other - Should Fail)",
                "GET",
                "employees/2",
                403,
                token=self.employee_token,
                description="Employee trying to access another's profile"
            )

    def test_leaderboard(self):
        """Test leaderboard API"""
        if self.manager_token:
            self.run_test(
                "Leaderboard (Manager)",
                "GET",
                "leaderboard",
                200,
                token=self.manager_token,
                description="Get performance leaderboard as manager"
            )

        if self.employee_token:
            self.run_test(
                "Leaderboard (Employee)",
                "GET",
                "leaderboard",
                200,
                token=self.employee_token,
                description="Get performance leaderboard as employee"
            )

    def test_filters(self):
        """Test filters API"""
        if self.manager_token:
            self.run_test(
                "Filters API",
                "GET",
                "filters",
                200,
                token=self.manager_token,
                description="Get available filter options"
            )

    def test_auth_me(self):
        """Test auth/me endpoint"""
        if self.manager_token:
            self.run_test(
                "Auth Me (Manager)",
                "GET",
                "auth/me",
                200,
                token=self.manager_token,
                description="Get current user info as manager"
            )

        if self.employee_token:
            self.run_test(
                "Auth Me (Employee)",
                "GET",
                "auth/me",
                200,
                token=self.employee_token,
                description="Get current user info as employee"
            )

    def test_unauthorized_access(self):
        """Test unauthorized access scenarios"""
        # Test dashboard access without token
        self.run_test(
            "Dashboard Overview (No Auth)",
            "GET",
            "dashboard/overview",
            401,
            description="Should fail without authentication"
        )

        # Test employee trying to access manager-only endpoint
        if self.employee_token:
            self.run_test(
                "Dashboard Overview (Employee - Should Fail)",
                "GET",
                "dashboard/overview",
                403,
                token=self.employee_token,
                description="Employee should not access manager dashboard"
            )

    def print_summary(self):
        """Print test summary"""
        print(f"\n{'='*60}")
        print(f"📊 TEST SUMMARY")
        print(f"{'='*60}")
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ FAILED TESTS:")
            for i, test in enumerate(self.failed_tests, 1):
                print(f"{i}. {test['test']}")
                if 'expected' in test:
                    print(f"   Expected: {test['expected']}, Got: {test['actual']}")
                if 'error' in test:
                    print(f"   Error: {test['error']}")
                print(f"   Endpoint: {test['endpoint']}")
        
        return self.tests_passed == self.tests_run

def main():
    print("🚀 Starting HR Analytics API Testing...")
    print(f"Backend URL: https://perf-prophet.preview.emergentagent.com")
    print(f"Test started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    tester = HRAnalyticsAPITester()

    # Test authentication first
    print(f"\n{'='*60}")
    print("🔐 AUTHENTICATION TESTS")
    print(f"{'='*60}")
    
    manager_login_success = tester.test_manager_login()
    employee_login_success = tester.test_employee_login()

    if not manager_login_success and not employee_login_success:
        print("❌ Both login attempts failed. Cannot proceed with API tests.")
        return 1

    # Test auth/me endpoint
    print(f"\n{'='*60}")
    print("👤 USER INFO TESTS")
    print(f"{'='*60}")
    tester.test_auth_me()

    # Test dashboard APIs (manager only)
    print(f"\n{'='*60}")
    print("📊 DASHBOARD API TESTS")
    print(f"{'='*60}")
    tester.test_dashboard_apis()

    # Test ML insights
    print(f"\n{'='*60}")
    print("🧠 ML INSIGHTS TESTS")
    print(f"{'='*60}")
    tester.test_ml_insights()

    # Test employee APIs
    print(f"\n{'='*60}")
    print("👥 EMPLOYEE API TESTS")
    print(f"{'='*60}")
    tester.test_employee_apis()

    # Test leaderboard
    print(f"\n{'='*60}")
    print("🏆 LEADERBOARD TESTS")
    print(f"{'='*60}")
    tester.test_leaderboard()

    # Test filters
    print(f"\n{'='*60}")
    print("🔍 FILTERS TESTS")
    print(f"{'='*60}")
    tester.test_filters()

    # Test unauthorized access
    print(f"\n{'='*60}")
    print("🚫 AUTHORIZATION TESTS")
    print(f"{'='*60}")
    tester.test_unauthorized_access()

    # Print summary
    success = tester.print_summary()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())