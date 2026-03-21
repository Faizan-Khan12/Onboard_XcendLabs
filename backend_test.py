#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class ClientFlowAPITester:
    def __init__(self, base_url="https://client-flow-16.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_result(self, test_name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {test_name}")
        if details:
            print(f"    {details}")

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f" (Expected: {expected_status})"
                try:
                    error_data = response.json()
                    details += f" - {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f" - {response.text[:100]}"
            
            self.log_result(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return {"status": "success"}
            return None

        except Exception as e:
            self.log_result(name, False, f"Error: {str(e)}")
            return None

    def test_health_check(self):
        """Test health endpoint"""
        return self.run_test("Health Check", "GET", "health", 200)

    def test_login(self, email, password):
        """Test login and get token"""
        response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data={"email": email, "password": password}
        )
        
        if response and 'token' in response:
            self.token = response['token']
            return True
        return False

    def test_register(self, email, password, name):
        """Test user registration"""
        response = self.run_test(
            "User Registration",
            "POST", 
            "auth/register",
            200,
            data={"email": email, "password": password, "name": name}
        )
        return response is not None

    def test_auth_me(self):
        """Test getting current user info"""
        return self.run_test("Get Current User", "GET", "auth/me", 200)

    def test_dashboard_metrics(self):
        """Test dashboard metrics endpoint"""
        response = self.run_test("Dashboard Metrics", "GET", "dashboard/metrics", 200)
        if response:
            required_fields = ['total_clients', 'pending_contracts', 'signed_contracts', 'total_revenue']
            missing_fields = [field for field in required_fields if field not in response]
            if missing_fields:
                self.log_result("Dashboard Metrics Fields", False, f"Missing fields: {missing_fields}")
                return False
            else:
                self.log_result("Dashboard Metrics Fields", True, "All required fields present")
        return response is not None

    def test_get_clients(self):
        """Test getting clients list"""
        return self.run_test("Get Clients List", "GET", "clients", 200)

    def test_create_client(self):
        """Test creating a new client"""
        test_client_data = {
            "name": f"Test Client {datetime.now().strftime('%H%M%S')}",
            "email": f"testclient{datetime.now().strftime('%H%M%S')}@example.com",
            "phone": "+1 (555) 123-4567",
            "company_name": "Test Company Inc",
            "payment_method": "credit_card",
            "payment_amount": 1500.00
        }
        
        response = self.run_test(
            "Create Client",
            "POST",
            "clients",
            200,
            data=test_client_data
        )
        
        if response and 'client' in response and 'contract' in response:
            self.test_client_id = response['client']['id']
            self.test_contract_token = response['contract']['signing_token']
            self.log_result("Client Creation Response", True, "Client and contract created successfully")
            return True
        else:
            self.log_result("Client Creation Response", False, "Missing client or contract in response")
            return False

    def test_get_client_detail(self):
        """Test getting client detail"""
        if not hasattr(self, 'test_client_id'):
            self.log_result("Get Client Detail", False, "No test client ID available")
            return False
            
        response = self.run_test(
            "Get Client Detail",
            "GET",
            f"clients/{self.test_client_id}",
            200
        )
        
        if response:
            required_sections = ['client', 'contracts', 'payments', 'activities']
            missing_sections = [section for section in required_sections if section not in response]
            if missing_sections:
                self.log_result("Client Detail Sections", False, f"Missing sections: {missing_sections}")
                return False
            else:
                self.log_result("Client Detail Sections", True, "All required sections present")
        return response is not None

    def test_signing_contract(self):
        """Test getting contract for signing (public endpoint)"""
        if not hasattr(self, 'test_contract_token'):
            # Use the provided test token
            self.test_contract_token = "TPIvyC1TllJyWQCxLDGNQMW-D3JlFHcdCxYohGzoAQE"
        
        # Test without auth token for public endpoint
        old_token = self.token
        self.token = None
        
        response = self.run_test(
            "Get Signing Contract",
            "GET",
            f"signing/{self.test_contract_token}",
            200
        )
        
        self.token = old_token
        
        if response:
            required_fields = ['contract', 'already_signed']
            missing_fields = [field for field in required_fields if field not in response]
            if missing_fields:
                self.log_result("Signing Contract Fields", False, f"Missing fields: {missing_fields}")
                return False
            else:
                self.log_result("Signing Contract Fields", True, "All required fields present")
        return response is not None

    def test_notifications(self):
        """Test notifications endpoints"""
        # Test get notifications
        notifications_response = self.run_test("Get Notifications", "GET", "notifications", 200)
        
        # Test unread count
        unread_response = self.run_test("Get Unread Count", "GET", "notifications/unread-count", 200)
        
        if unread_response and 'count' not in unread_response:
            self.log_result("Unread Count Format", False, "Missing 'count' field in response")
            return False
        else:
            self.log_result("Unread Count Format", True, "Count field present")
        
        return notifications_response is not None and unread_response is not None

    def test_contracts_list(self):
        """Test getting contracts list"""
        return self.run_test("Get Contracts List", "GET", "contracts", 200)

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting ClientFlow API Tests")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test health check first
        self.test_health_check()
        
        # Test authentication
        login_success = self.test_login("admin@agency.com", "admin123")
        if not login_success:
            print("❌ Login failed - cannot continue with authenticated tests")
            return False
        
        # Test authenticated endpoints
        self.test_auth_me()
        self.test_dashboard_metrics()
        self.test_get_clients()
        self.test_create_client()
        self.test_get_client_detail()
        self.test_notifications()
        self.test_contracts_list()
        
        # Test public endpoints
        self.test_signing_contract()
        
        print("=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return False

def main():
    """Main test runner"""
    tester = ClientFlowAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/backend_api_results.json', 'w') as f:
        json.dump({
            'summary': {
                'total_tests': tester.tests_run,
                'passed_tests': tester.tests_passed,
                'success_rate': f"{(tester.tests_passed/tester.tests_run*100):.1f}%" if tester.tests_run > 0 else "0%",
                'timestamp': datetime.now().isoformat()
            },
            'results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())