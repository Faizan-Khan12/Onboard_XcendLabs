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

    # ========== PHASE 2 ADMIN PANEL TESTS ==========
    
    def test_admin_users_list(self):
        """Test admin users list endpoint"""
        response = self.run_test("Admin - Get Users List", "GET", "admin/users", 200)
        if response:
            if isinstance(response, list) and len(response) > 0:
                required_fields = ['id', 'email', 'name', 'role']
                user = response[0]
                missing_fields = [field for field in required_fields if field not in user]
                if missing_fields:
                    self.log_result("Admin Users List Fields", False, f"Missing fields: {missing_fields}")
                    return False
                else:
                    self.log_result("Admin Users List Fields", True, "All required fields present")
            else:
                self.log_result("Admin Users List Format", False, "Expected non-empty list")
                return False
        return response is not None

    def test_admin_update_user_role(self):
        """Test admin update user role endpoint"""
        # First get users list to find a user to update
        users_response = self.run_test("Admin - Get Users for Role Update", "GET", "admin/users", 200)
        if not users_response or len(users_response) < 2:
            self.log_result("Admin Role Update", False, "Need at least 2 users to test role update")
            return False
        
        # Find a non-admin user to update (don't update current admin)
        target_user = None
        for user in users_response:
            if user['email'] != 'admin@agency.com':
                target_user = user
                break
        
        if not target_user:
            self.log_result("Admin Role Update", False, "No non-admin user found to test role update")
            return False
        
        # Update role to admin then back to member
        original_role = target_user['role']
        new_role = 'admin' if original_role == 'member' else 'member'
        
        response = self.run_test(
            "Admin - Update User Role",
            "PUT",
            f"admin/users/{target_user['id']}/role",
            200,
            data={"role": new_role}
        )
        
        # Revert back to original role
        if response:
            self.run_test(
                "Admin - Revert User Role",
                "PUT", 
                f"admin/users/{target_user['id']}/role",
                200,
                data={"role": original_role}
            )
        
        return response is not None

    def test_admin_database_tables(self):
        """Test admin database table access"""
        tables_to_test = ['clients', 'contracts', 'team_users']
        all_success = True
        
        for table in tables_to_test:
            response = self.run_test(
                f"Admin - Get {table} Table",
                "GET",
                f"admin/table/{table}",
                200
            )
            if not response:
                all_success = False
            elif isinstance(response, list):
                self.log_result(f"Admin {table} Table Format", True, f"Got {len(response)} records")
            else:
                self.log_result(f"Admin {table} Table Format", False, "Expected list response")
                all_success = False
        
        return all_success

    def test_admin_update_record(self):
        """Test admin record update functionality"""
        # Get a client record to update
        clients_response = self.run_test("Admin - Get Clients for Update", "GET", "admin/table/clients", 200)
        if not clients_response or len(clients_response) == 0:
            self.log_result("Admin Record Update", False, "No client records found to test update")
            return False
        
        client = clients_response[0]
        original_status = client.get('status', 'active')
        new_status = 'inactive' if original_status == 'active' else 'active'
        
        # Update the client status
        response = self.run_test(
            "Admin - Update Client Record",
            "PUT",
            f"admin/table/clients/{client['id']}",
            200,
            data={"status": new_status}
        )
        
        # Revert back to original status
        if response:
            self.run_test(
                "Admin - Revert Client Record",
                "PUT",
                f"admin/table/clients/{client['id']}",
                200,
                data={"status": original_status}
            )
        
        return response is not None

    # ========== PHASE 2 CLIENT PORTAL TESTS ==========
    
    def test_portal_link_generation(self):
        """Test client portal link generation"""
        if not hasattr(self, 'test_client_id'):
            self.log_result("Portal Link Generation", False, "No test client ID available")
            return False
        
        response = self.run_test(
            "Portal - Generate Link",
            "GET",
            f"portal/link/{self.test_client_id}",
            200
        )
        
        if response and 'token' in response and 'client_id' in response:
            self.portal_token = response['token']
            self.log_result("Portal Link Fields", True, "Token and client_id present")
            return True
        else:
            self.log_result("Portal Link Fields", False, "Missing token or client_id")
            return False

    def test_portal_data_access(self):
        """Test client portal data access (public endpoint)"""
        if not hasattr(self, 'test_client_id') or not hasattr(self, 'portal_token'):
            # Use existing test client if available
            test_client_id = "existing-client-id"  # This will be replaced with actual client
            # Generate token for existing client
            portal_response = self.run_test("Portal - Get Link for Test", "GET", f"portal/link/{test_client_id}", 200)
            if not portal_response:
                self.log_result("Portal Data Access", False, "Could not generate portal link for test")
                return False
            self.portal_token = portal_response['token']
            self.test_client_id = test_client_id
        
        # Test without auth token for public endpoint
        old_token = self.token
        self.token = None
        
        response = self.run_test(
            "Portal - Get Client Data",
            "GET",
            f"portal/{self.test_client_id}/{self.portal_token}",
            200
        )
        
        self.token = old_token
        
        if response:
            required_sections = ['client', 'contracts', 'payments']
            missing_sections = [section for section in required_sections if section not in response]
            if missing_sections:
                self.log_result("Portal Data Sections", False, f"Missing sections: {missing_sections}")
                return False
            else:
                self.log_result("Portal Data Sections", True, "All required sections present")
        
        return response is not None

    # ========== PHASE 2 PDF EXPORT TESTS ==========
    
    def test_contract_pdf_export(self):
        """Test contract PDF export"""
        # Get a contract to test PDF export
        contracts_response = self.run_test("PDF - Get Contracts for Export", "GET", "contracts", 200)
        if not contracts_response or len(contracts_response) == 0:
            self.log_result("Contract PDF Export", False, "No contracts found to test PDF export")
            return False
        
        contract = contracts_response[0]
        
        # Test PDF export endpoint - this should return PDF bytes
        url = f"{self.base_url}/contracts/{contract['id']}/pdf"
        headers = {'Authorization': f'Bearer {self.token}'}
        
        try:
            response = requests.get(url, headers=headers, timeout=10)
            success = response.status_code == 200 and response.headers.get('content-type') == 'application/pdf'
            
            if success:
                self.log_result("Contract PDF Export", True, f"PDF generated ({len(response.content)} bytes)")
            else:
                self.log_result("Contract PDF Export", False, f"Status: {response.status_code}, Content-Type: {response.headers.get('content-type')}")
            
            return success
        except Exception as e:
            self.log_result("Contract PDF Export", False, f"Error: {str(e)}")
            return False

    def test_signing_pdf_export(self):
        """Test signing PDF export (public endpoint)"""
        if not hasattr(self, 'test_contract_token'):
            self.test_contract_token = "TPIvyC1TllJyWQCxLDGNQMW-D3JlFHcdCxYohGzoAQE"
        
        # Test PDF export endpoint - this should return PDF bytes (no auth required)
        url = f"{self.base_url}/signing/{self.test_contract_token}/pdf"
        
        try:
            response = requests.get(url, timeout=10)
            success = response.status_code == 200 and response.headers.get('content-type') == 'application/pdf'
            
            if success:
                self.log_result("Signing PDF Export", True, f"PDF generated ({len(response.content)} bytes)")
            else:
                self.log_result("Signing PDF Export", False, f"Status: {response.status_code}, Content-Type: {response.headers.get('content-type')}")
            
            return success
        except Exception as e:
            self.log_result("Signing PDF Export", False, f"Error: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all API tests including Phase 2 features"""
        print("🚀 Starting ClientFlow API Tests (Phase 2)")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test health check first
        self.test_health_check()
        
        # Test authentication
        login_success = self.test_login("admin@agency.com", "admin123")
        if not login_success:
            print("❌ Login failed - cannot continue with authenticated tests")
            return False
        
        # Test Phase 1 endpoints (existing functionality)
        print("\n📋 Testing Phase 1 Features...")
        self.test_auth_me()
        self.test_dashboard_metrics()
        self.test_get_clients()
        self.test_create_client()
        self.test_get_client_detail()
        self.test_notifications()
        self.test_contracts_list()
        
        # Test Phase 2 Admin Panel features
        print("\n🛡️  Testing Phase 2 Admin Panel Features...")
        self.test_admin_users_list()
        self.test_admin_update_user_role()
        self.test_admin_database_tables()
        self.test_admin_update_record()
        
        # Test Phase 2 Client Portal features
        print("\n🌐 Testing Phase 2 Client Portal Features...")
        self.test_portal_link_generation()
        self.test_portal_data_access()
        
        # Test Phase 2 PDF Export features
        print("\n📄 Testing Phase 2 PDF Export Features...")
        self.test_contract_pdf_export()
        self.test_signing_pdf_export()
        
        # Test public endpoints
        print("\n🌍 Testing Public Endpoints...")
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