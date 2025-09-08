# Generic Connector Testing Setup Guide

## 🚀 Quick Setup for Any Connector

This ActionTest.js tool is **completely generic** and works with any connector. Follow these simple steps:

### 1. File Structure Requirements

Your connector should have this structure:
```
your-connector/
├── Actions/                    # Directory containing all actions
│   ├── ActionName1/           # Individual action folders
│   │   ├── config.json        # Action configuration
│   │   └── actionVariables.json # Action input/output variables
│   ├── ActionName2/
│   └── ...
├── auth.config.json           # App authentication configuration
├── .config                    # Credentials and token (create this)
├── ActionTest.js              # This testing tool
└── app.js                     # Your connector logic (optional)
```

### 2. Required Configuration Files

#### `auth.config.json` - App Configuration
```json
{
  "ID": 1001,
  "Name": "YourConnector",
  "Label_c": "Your Service Name",
  "AuthType_c": "ApiKey",
  "AuthMapping_c": "{\"Authorization\": \"Bearer {{API_KEY}}\"}",
  "AuthTokenPlacement_c": "Header"
}
```

#### `.config` - Credentials (Create this file)
```json
{
  "credentials": {
    "API_KEY": "your_actual_api_key_here"
  },
  "token": "Bearer your_test_token_here"
}
```

#### Action `config.json` Example
```json
{
  "ID": 12345,
  "Name": "CreateUser",
  "Label_c": "Create User",
  "Type_c": "Action",
  "Description_c": "Creates a new user",
  "Url_c": "https://api.yourservice.com/users",
  "Method_c": "POST"
}
```

#### Action `actionVariables.json` Example
```json
[
  {
    "ID": "var1",
    "Name": "email",
    "Label_c": "Email Address",
    "Type_c": "String",
    "Direction_c": "Input",
    "IsRequired_c": true,
    "Placeholder_c": "user@example.com",
    "SampleValue_c": "john@example.com"
  },
  {
    "ID": "var2", 
    "Name": "name",
    "Label_c": "Full Name",
    "Type_c": "String",
    "Direction_c": "Input",
    "IsRequired_c": true,
    "Placeholder_c": "Full Name",
    "SampleValue_c": "John Doe"
  }
]
```

### 3. Supported Field Types

The tool automatically generates appropriate test data for:

| Field Type | Valid Example | Invalid Example |
|------------|---------------|-----------------|
| **Email** | `test@example.com` | `invalid-email-format` |
| **ID** | `12345` | `invalid_id_string` |
| **URL** | `https://example.com` | `not-a-valid-url` |
| **Date** | `2024-01-15` | `invalid-date-format` |
| **Number** | `123` | `not_a_number` |
| **Boolean** | `true` | `not_boolean` |
| **Array** | `["item1","item2"]` | `invalid_json_array` |
| **Phone** | `+1234567890` | `invalid-phone-format` |

### 4. API Endpoints Configuration

Update these endpoints in ActionTest.js if needed:
```javascript
// API configuration (lines 21-26)
this.api = {
    endpoint: 'https://test.integrately.com/p/platform/simulate',  // Testing endpoint
    appId: null,
    credentials: {},
    token: ''
};
```

### 5. Usage Examples

```bash
# Test single action
node ActionTest.js test "CreateUser"

# Test all actions in your connector
node ActionTest.js test "All actions"

# Test specific actions
node ActionTest.js test "CreateUser,UpdateUser,DeleteUser"

# Generate test cases for all actions
node ActionTest.js generate
```

### 6. Customization Options

#### Add Custom Field Mappings
Edit the `fieldMappings` object in `generateValidValueForField()` method:
```javascript
const fieldMappings = {
    // Add your service-specific fields
    customField: 'custom_test_value',
    specialId: 'SPECIAL_123',
    // ... existing mappings
};
```

#### Modify Test Scenarios
Edit the `initializeTestScenarios()` method to add/modify test scenarios:
```javascript
{
    name: 'Custom Test Scenario',
    description: 'Your custom test description',
    expectedErrorCode: 'YourExpectedCode',
    credentialsModifier: (creds) => creds,
    actionParamsModifier: (params) => params
}
```

### 7. Connector Examples

This tool works with any service:

- **CRM**: Salesforce, HubSpot, Pipedrive
- **E-commerce**: Shopify, WooCommerce, Magento
- **Email**: MailChimp, SendGrid, Constant Contact
- **Social**: Facebook, Twitter, LinkedIn
- **Payment**: Stripe, PayPal, Square
- **Storage**: Google Drive, Dropbox, OneDrive
- **Communication**: Slack, Discord, Teams

### 8. Troubleshooting

#### No Actions Found
- Ensure `Actions/` directory exists
- Check action folders contain `config.json` and `actionVariables.json`

#### Authentication Errors
- Verify `.config` file exists with valid credentials
- Check `auth.config.json` has correct app ID

#### Test Failures
- Review API endpoint configuration
- Verify action URLs and methods are correct
- Check field mappings match your service's requirements

### 9. Advanced Configuration

#### Custom Dropdown Values
For `DynamicDropdown` fields, the tool automatically fetches real values from:
```
https://test.integrately.com/p/platform/dropdown
```

#### Custom Validation
Override the `evaluateTestResult()` method for custom pass/fail logic.

---

## 🎯 Ready to Test!

1. Copy `ActionTest.js` to your connector directory
2. Create the required configuration files
3. Run `node ActionTest.js` to see usage
4. Start testing with `node ActionTest.js test "All actions"`

The tool will automatically adapt to your connector's structure and generate appropriate test data for all field types!
