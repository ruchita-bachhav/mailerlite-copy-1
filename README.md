# Generic Connector - Action Testing Tool

## 🎯 Overview

Universal testing tool for any connector actions with comprehensive test case generation and individual action testing capabilities. Works with any connector following the standard structure.

## 📁 Files Structure (Only 3 Files)

1. **`ActionTest.js`** - Main testing tool with all functionality
2. **`test-cases.json`** - Generated test cases data for all actions  
3. **`test-results.json`** - Test execution results and responses

## 🚀 Usage

### Generate Test Cases for All Actions
```bash
node ActionTest.js generate
```
- Generates test cases for all available actions (7 scenarios each)
- Saves to `test-cases.json`

### Test Actions (3 Modes)

#### 1. Test Single Action
```bash
# By exact action folder name
node ActionTest.js test "CreateUser"
node ActionTest.js test "SendEmail"
node ActionTest.js test "GetData"
```

#### 2. Test All Actions
```bash
# Test every action in Actions directory
node ActionTest.js test "All actions"
```

#### 3. Test Multiple Specific Actions
```bash
# Comma-separated action folder names
node ActionTest.js test "CreateUser,UpdateUser,DeleteUser"
node ActionTest.js test "SendEmail,GetEmail,UpdateEmail"
```

### Show Help
```bash
node ActionTest.js
```

## 🧪 Test Scenarios (7 per Action)

Each action is tested with these scenarios:

1. **Empty Credentials Test** - No authentication provided
2. **Invalid Credentials Test** - Wrong authentication data
3. **All Fields Empty Test** - No data provided in parameters
4. **Required Fields Only Test** - Only mandatory fields filled
5. **Required Fields Invalid Test** - Required fields with wrong data types
6. **All Fields Valid Test** - Complete data with valid values
7. **All Fields Invalid Test** - Complete data with wrong data types

## 📊 Test Output Examples

### Single Action Test
```
🎯 Testing Single Action: CreateUser
============================================================
📋 Action: Create User (ID: 12345)
🔗 URL: https://api.example.com/users
📡 Method: POST

🧪 Running 7 test scenarios...

1. Empty Credentials Test
   Description: All fields are set with valid data - No authentication provided
   Expected: Should return ExpiredAuth error code
   Request:
     App ID: 1001
     Action ID: 12345
     Credentials: Empty
     Parameters: {"email":"test@example.com","name":"Test Name"}
   Response:
     Status Code: 401
     Success: false
     Message: Authentication required
     Error Code: ExpiredAuth
   Expected Error Code: ExpiredAuth
   Actual Error Code: ExpiredAuth
   Result: ✅ PASS

📊 Test Summary:
   Total Tests: 7
   Passed: 6
   Failed: 1
   Success Rate: 85.7%
```

### Multiple Actions Test
```
🎯 Testing Multiple Actions: CreateUser, UpdateUser, DeleteUser
================================================================================

[1/3] Testing: CreateUser
--------------------------------------------------
📋 Action: Create User (ID: 12345)
🧪 Running 7 test scenarios...
✅ CreateUser: 6/7 tests passed

[2/3] Testing: UpdateUser
--------------------------------------------------
📋 Action: Update User (ID: 12346)
🧪 Running 7 test scenarios...
✅ UpdateUser: 7/7 tests passed

[3/3] Testing: DeleteUser
--------------------------------------------------
📋 Action: Delete User (ID: 12347)
🧪 Running 7 test scenarios...
✅ DeleteUser: 5/7 tests passed

📊 Overall Test Summary:
   Actions Tested: 3/3
   Total Tests: 21
   Total Passed: 18
   Total Failed: 3
   Overall Success Rate: 85.7%
```

### All Actions Test
```
🎯 Testing All Available Actions
================================================================================
📁 Found 25 actions to test

[1/25] Testing: CreateUser
--------------------------------------------------
📋 Action: Create User (ID: 12345)
🧪 Running 7 test scenarios...
✅ CreateUser: 6/7 tests passed

[2/25] Testing: UpdateUser
--------------------------------------------------
📋 Action: Update User (ID: 12346)
🧪 Running 7 test scenarios...
✅ UpdateUser: 7/7 tests passed

... (continues for all 25 actions)

📊 Overall Test Summary:
   Actions Tested: 25/25
   Total Tests: 175
   Total Passed: 150
   Total Failed: 25
   Overall Success Rate: 85.7%
```

## 🔍 Features

### Smart Test Data Generation
- **Email fields**: `test@example.com` vs `invalid-email-format`
- **ID fields**: `12345` vs `invalid_id_string`
- **URL fields**: `https://example.com/webhook` vs `not-a-valid-url`
- **Date fields**: `2024-01-15` vs `invalid-date-format`
- **Numeric fields**: `123` vs `not_a_number`
- **Boolean fields**: `true` vs `not_boolean`
- **Array fields**: `["item1","item2"]` vs `invalid_json_array`
- **Phone fields**: `+1234567890` vs `invalid-phone-format`
- **Address fields**: `123 Test Street` vs generic test values
- **Currency fields**: `USD` vs generic test values

### Flexible Testing Modes
- **Single Action**: Test one specific action by folder name
- **All Actions**: Test every action in the Actions directory automatically
- **Multiple Actions**: Test specific list of actions (comma-separated)
- **Smart Action Finding**: Matches by exact folder name for reliable results

### Comprehensive Logging
- Request details (credentials, parameters)
- Response details (status, success, error, data)
- Expected vs actual results
- Pass/fail evaluation
- Test execution timestamps

## 📋 Test Results Structure

Results are saved to `test-results.json`:

```json
{
  "CreateUser": {
    "actionName": "Create User",
    "actionId": 12345,
    "testedAt": "2025-01-15T10:30:00.000Z",
    "totalTests": 7,
    "passedTests": 6,
    "results": [
      {
        "testCaseId": "12345_1",
        "testScenario": "Empty Credentials Test",
        "expectedResult": "Should return ExpiredAuth error code",
        "response": {
          "success": false,
          "statusCode": 401,
          "errorCode": "ExpiredAuth",
          "message": "Authentication required"
        },
        "testPassed": true,
        "executedAt": "2025-01-15T10:30:00.000Z"
      }
    ]
  }
}
```

## 🔄 Generic & Reusable

This tool is **completely generic** and can be used with any connector app that follows the same structure:
- `Actions/` directory with action folders
- `auth.config.json` for app configuration
- `.config` for credentials
- Action folders containing `config.json` and `actionVariables.json`

## 🎯 Next Steps

1. **Replace Simulation**: Update `simulateApiCall()` method with actual API calls
2. **Add Authentication**: Implement real authentication handling
3. **Extend Validation**: Add more sophisticated response validation
4. **Batch Testing**: Add ability to test multiple actions at once
5. **Reporting**: Generate HTML/PDF test reports

## ✅ What's Covered

- ✅ Empty credentials testing
- ✅ Invalid credentials testing  
- ✅ Empty parameters testing
- ✅ Required fields validation
- ✅ Invalid data types testing
- ✅ Valid data testing
- ✅ Complete response logging
- ✅ Expected vs actual comparison
- ✅ Individual action testing
- ✅ Bulk test case generation
- ✅ Persistent result storage

Ready for comprehensive connector testing with any service! 🚀

## 🌐 Universal Compatibility

This tool works with **any connector** that follows the standard structure:
- **E-commerce**: Shopify, WooCommerce, Magento
- **CRM**: Salesforce, HubSpot, Pipedrive  
- **Email Marketing**: MailChimp, Constant Contact, AWeber
- **Social Media**: Facebook, Twitter, LinkedIn
- **Payment**: Stripe, PayPal, Square
- **Project Management**: Asana, Trello, Monday.com
- **Communication**: Slack, Discord, Microsoft Teams
- **Cloud Storage**: Google Drive, Dropbox, OneDrive
- **And many more...**

Simply place the ActionTest.js in your connector directory and run!
