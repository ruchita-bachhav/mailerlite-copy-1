# Integrately Connector Rules

## Overview
This document contains rules, templates, and guidelines for creating connectors, actions, triggers, and other components in any connector project. When provided with an endpoint, follow these rules to generate complete connector details.

## Project Structure
Actions/
├── [Action Name]/
│   ├── config.json
│   ├── actionVariables.json
│   └── index.js

📁 Actions
    📁 Action name
        📄 config.json
        📄 index.js
        📄 actionVariables.json
📁 Attachments
    📄 API.txt
    📄 cURL.txt
📄 app.js
📄 auth.config.json

### File Details
- **app.js**: Contains the app script
- **auth.config.json**: Contains app metadata (excluding script)

### App.js Content Rule
**CRITICAL RULE**: If app.js is empty, you MUST add the standard error handling and status code mapping code.

#### Required App.js Content:
var app = {
    errorStatusCodeMap: function () {
        return {
            401: "expiredAuth",
            403: "expiredAuth", 
            429: "rateLimitError",
            500: "retry",
            502: "downTimeError",
            400: "softError",
            404: "softError",
            422: "softError",
            201: "success",
            200: "success"
        };
    },
    checkErrorMessage: function(responseBody, statusCode) {
        var message = "";
        var isError = false;
        var fn = "success";

        if (responseBody) {
            responseBody = JSON.parse(responseBody);
        }
        fn = app.errorStatusCodeMap()[statusCode];
        if (responseBody.error) {
            isError = true;
            message = responseBody.error;
        }
        return {
            isErrorFound: isError,
            message: message,
            fn: fn
        };
    }
};

#### Why This Code is Required:
- **Standardized Error Handling**: Provides consistent error handling across all actions
- **Status Code Mapping**: Maps HTTP status codes to appropriate error types
- **Response Parsing**: Safely parses JSON response bodies
- **Error Detection**: Identifies and extracts error messages from API responses
- **Function Mapping**: Returns appropriate function names for different error scenarios

#### Status Code Meanings:
- **401/403**: Authentication expired or unauthorized
- **429**: Rate limit exceeded
- **500**: Server error (retryable)
- **502**: Service downtime
- **400/404/422**: Client errors (soft errors)
- **200/201**: Success responses

#### Dynamic Error Response Handling Rule:
**CRITICAL RULE**: When API documentation provides error response samples, analyze the error structure and customize the checkErrorMessage function accordingly.

##### Common Error Response Patterns to Handle:

1. **Validation Errors with Field-Specific Messages**:
{
  "message": "The given data was invalid.",
  "errors": {
    "email": ["The email must be provided."],
    "name": ["The name field is required."]
  }
}
**Required Handling**: Add logic to process responseBody.errors and format as "field: message"

2. **Simple Message Field**:
{
  "message": "Resource not found"
}
**Required Handling**: Add logic to check responseBody.message

3. **Custom Error Objects**:
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input"
  }
}
**Required Handling**: Customize based on the specific error object structure

##### Implementation Guidelines:
- **Analyze API Docs**: Look for error response examples in the API documentation
- **Identify Pattern**: Determine the error response structure (error object, errors object, message field, etc.)
- **Update Logic**: Modify the checkErrorMessage function to handle the specific pattern
- **Test Scenarios**: Ensure all documented error cases are handled
- **Field Mapping**: For validation errors, map field names to user-friendly labels
- **Default Fallback**: Keep the default responseBody.error handling as fallback

### Actions Structure
- Each action has its own folder
- Each action folder contains 3 files:
  - **config.json**: Contains all action metadata except the action script
  - **index.js**: Contains the action script
  - **actionVariables.json**: Contains input parameters for requests including headers, body, and raw body parameters

## Authentication Types

### Configuration
For authentication configuration, use:
"AuthType_c": "ApiKey",
"AuthMapping_c": "{\"apiKey\": \"{{api_key}}\"}"

### AuthType_c Options
Available authentication types: None, Basic, ApiKey, OAuth1, OAuth2, OAuth2Pkce, Bearer, Digest, Aws

#### 1. None
- **Usage**: Rarely used, typically for apps with no actions and only static webhook triggers
- **AuthMapping_c**: Empty string ""

#### 2. Basic
- **Usage**: Basic authentication using username and password
- **AuthMapping_c**: "{\"username\": \"{{username}}\",\"password\": \"{{password}}\"}"

#### 3. ApiKey
- **Usage**: For API key authentication, Bearer tokens, or custom token formats
- **AuthMapping_c**: Configure based on the required format
(e.g., "{\"Authorization\": \"Bearer {{token}}\"}" or "{\"Authorization\": \"Bearer {{api_key}}\"}" or
    "{\"api_key\": \"{{api_key}}\"}" )
- **Note**: Use this for Bearer tokens as well, not OAuth

#### 4. OAuth2
- **Usage**: When the API specifies OAuth2 authentication
- **AuthMapping_c**: "{\"access_token\": \"{{access_token}}\",\"refresh_token\": \"{{refresh_token}}\"}"
- **Additional Configuration**:
  "ClientId_c": "",
  "ClientSecret_c": "",
  "AuthorizationUrl_c": "",
  "AccessTokenUrl_c": "",
  "RequestTokenUrl_c": "",
  "RefreshTokenUrl_c": "",
  "Scopes_c": ""

#### Rarely Used Types
- OAuth1, OAuth2Pkce, Digest, Aws

### AuthTokenPlacement_c
Specifies where credentials are passed in the request:
- **Options**: None, Url, Query, Body, Header
- **Source**: Determined from API documentation

## API Documentation Parameter Handling Rules

### MANDATORY: Add ALL Variables from API Documentation
**CRITICAL RULE**: You MUST add ALL variables mentioned in the API documentation to actionVariables.json. This is NOT optional - every parameter, header, and field documented in the API must be included.

### Action Variables from API Documentation
When creating action variables from API documentation, follow these rules:

1. **Request Parameters - ALL MUST BE ADDED**
   - **URL Parameters**: **MANDATORY** - Add ALL path parameters (e.g., /users/{userId}, /orders/{orderId}/items/{itemId}) as action variables with Placement_c: "Url"
   - **Query Parameters**: **MANDATORY** - Add ALL query string parameters (e.g., ?limit=10&offset=0&sort=name) as action variables with Placement_c: "Query"
   - **Request Body**: **MANDATORY** - Add ALL body parameters, fields, and nested objects as action variables with Placement_c: "Body"

2. **Headers Handling - ALL NON-AUTH HEADERS MUST BE ADDED**
   - **Include**: **MANDATORY** - Add ALL headers mentioned in API documentation EXCEPT authentication headers
   - **Exclude**: Do not add Authorization, Bearer, API-Key, or similar authentication headers
   - **Check Existing**: Only add headers that are not already present in the action variables
   - **Common Headers**: Always include Content-Type and Accept headers when required by the API
   - **InstantTrigger Exception**: **CRITICAL RULE** - For InstantTrigger actions, DO NOT add Content-Type and Accept headers to actionVariables.json

3. **Body Parameters - ALL FIELDS MUST BE ADDED**
   - **Check Existing**: Only add body parameters that are not already present in the action variables
   - **Required Fields**: Mark parameters as required (IsRequired_c: true) if specified as mandatory in API docs
   - **Optional Fields**: Mark parameters as optional (IsRequired_c: false) if specified as optional in API docs
   - **Nested Objects**: Add ALL nested object properties and array elements as separate action variables
   - **All Data Types**: Include String, Number, Boolean, Object, Array, Date, and any other types specified in the API documentation

4. **Parameter Validation**
   - **Type Matching**: Ensure parameter types match the API documentation (String, Number, Boolean, etc.)
   - **Sample Values**: Use realistic sample values from API documentation examples
   - **Descriptions**: Include clear descriptions from API documentation

### COMPREHENSIVE VARIABLE ADDITION CHECKLIST
Before finalizing any action, verify that you have added:

- [ ] **ALL URL path parameters** (e.g., {userId}, {orderId}, {itemId})
- [ ] **ALL query parameters** (e.g., limit, offset, sort, filter, page, per_page)
- [ ] **ALL request body fields** (including nested objects and arrays)
- [ ] **ALL headers** (except authentication headers)
- [ ] **ALL required fields** marked as required
- [ ] **ALL optional fields** marked as optional
- [ ] **ALL data types** properly specified
- [ ] **ALL sample values** from API documentation
- [ ] **ALL descriptions** from API documentation

### FAILURE TO ADD ALL VARIABLES IS NOT ACCEPTABLE
- Missing any documented parameter will result in incomplete connector functionality
- Users expect ALL documented options to be available in the connector
- Partial implementation creates poor user experience and support issues
- Always err on the side of including too many variables rather than too few

### PRESERVATION OF EXISTING ACTION VARIABLES
**CRITICAL RULE**: When updating or modifying existing actions, NEVER remove fields from previously created actionVariables.json.

#### Why This Rule Exists:
- Removing existing variables breaks existing user workflows and integrations
- Users may have configured their automations using these variables
- Removing variables can cause data loss and integration failures
- Backward compatibility is essential for production connectors

#### What You MUST Do:
- **Keep ALL existing variables** in actionVariables.json
- **Add new variables** as needed for new API features
- **Update variable properties** (descriptions, sample values, etc.) if API documentation changes
- **Mark deprecated variables** as optional rather than removing them
- **Preserve variable order** when possible to maintain user familiarity

#### CRITICAL: ActionId_c Preservation Rule
**MANDATORY RULE**: Do not change or remove ActionId_c of already added action variables.

**Why This Rule is Essential:**
- ActionId_c links variables to their parent action
- Changing ActionId_c breaks the relationship between action and variables
- Removing ActionId_c makes variables orphaned and unusable
- This field is critical for platform functionality and variable binding

**What You MUST NOT Do:**
- ❌ Remove ActionId_c field from existing action variables
- ❌ Change the ActionId_c value for existing variables
- ❌ Modify ActionId_c structure or format
- ❌ Set ActionId_c to null or empty values

**What You MUST Keep:**
- ✅ Preserve existing ActionId_c values exactly as they are
- ✅ Maintain ActionId_c format (numeric ID or object with ID/Name)
- ✅ Keep ActionId_c for all existing variables when adding new ones
- ✅ Only add ActionId_c to new variables when creating them

#### CRITICAL: Adding Variables Rule
**MANDATORY RULE**: When instructed to "add variables" to an existing action, do NOT modify, remove, or change ANY existing action variables.

**ONLY ADD NEW VARIABLES:**
- **First check if variable already exists** by Name field in actionVariables.json
- If variable already exists, do NOT add it again (avoid duplicates)
- Only add variables that are NOT already present in the action
- Append new variables to the existing actionVariables.json array
- Do not modify existing variable properties (Name, Type_c, Label_c, etc.)
- Do not change existing variable order or structure
- Do not remove any existing variables even if they seem redundant
- Only add the specifically requested new variables

**Example - CORRECT approach:**
If actionVariables.json has variables A, B, C and user asks to "add variable D":
- Check: Does variable D already exist? NO
- Result: Keep A, B, C exactly as they are + Add new variable D
- Do NOT modify A, B, or C in any way

**Example - DUPLICATE PREVENTION:**
If actionVariables.json has variables A, B, C and user asks to "add variable B":
- Check: Does variable B already exist? YES
- Result: Keep A, B, C exactly as they are + Do NOT add duplicate B
- Message: "Variable B already exists in actionVariables.json"

**Example - WRONG approach:**
- Modifying existing variable A while adding variable D
- Removing existing variable B because it seems similar to new variable D
- Changing the order of existing variables A, B, C
- Adding duplicate variables without checking existing ones

#### What You MUST NOT Do:
- ❌ Remove any existing action variables
- ❌ Change variable names without proper migration
- ❌ Remove required fields that users depend on
- ❌ Delete variables even if they seem unused

#### Exception Cases:
- Only remove variables if they are confirmed to be unused AND the action is in development/testing phase
- If removal is absolutely necessary, provide clear migration documentation
- Consider versioning the action instead of modifying existing variables

### ARRAY OF OBJECTS HANDLING RULES
**CRITICAL RULE**: When API documentation contains arrays of objects, properly structure action variables to handle nested data.

#### Array of Objects Structure:
When the API documentation shows an array of objects like:
{
  "emails": [
    {
      "name": "",
      "email": ""
    }
  ]
}

### ARRAY OF STRINGS HANDLING RULES
**CRITICAL RULE**: When API documentation contains array of string fields, configure them as string type and handle conversion in Pre function.

#### Array of Strings Structure:
When the API documentation shows an array of strings like:
{
  "tags": ["tag1", "tag2", "tag3"],
  "categories": ["category1", "category2"],
  "skills": ["skill1", "skill2", "skill3"]
}

#### Action Variables Configuration for Array of Strings:
For array of string fields, create action variables with:

1. **Type_c**: Set to "String" (not Array)
2. **Name**: Use the field name as shown in API (e.g., "tags", "categories", "skills")
3. **Placement_c**: Set to "Body" for request body arrays
4. **IsRequired_c**: Set based on API documentation requirements
5. **SampleValue_c**: Use comma-separated format (e.g., "tag1,tag2,tag3")

#### Example Configuration for Array of Strings:
{
  "Name": "tags",
  "Label_c": "Tags", 
  "Type_c": "String",
  "Placement_c": "Body",
  "IsRequired_c": false,
  "SampleValue_c": "tag1,tag2,tag3",
  "Description_c": "Comma-separated list of tags"
}

#### Pre Function Handling for Array of Strings:
**MANDATORY**: Add conversion logic in the Pre function to convert comma-separated strings to arrays:

Example implementation:
// Handle array of string fields in Pre function
if(requestBody.tags){
  requestBody.tags = requestBody.tags.split(',');
}

if(requestBody.categories){
  requestBody.categories = requestBody.categories.split(',');
}

if(requestBody.skills){
  requestBody.skills = requestBody.skills.split(',');
}

#### General Pattern for Array of String Fields:
For any field that is documented as array of strings in the API:

1. **Action Variable Setup**:
   - Type_c: "String" 
   - SampleValue_c: Use comma-separated format
   - Description should mention "comma-separated"

2. **Pre Function Logic**:
   Example pattern:
   if(requestBody.[fieldName]){
     requestBody.[fieldName] = requestBody.[fieldName].split(',');
   }

3. **User Input**: Users will enter comma-separated values like "value1,value2,value3"
4. **API Output**: Pre function converts to proper array format: ["value1","value2","value3"]

#### Key Points for Array of String Fields:
- **Type Configuration**: Always use "String" type, never "Array" type
- **User Experience**: Comma-separated input is more user-friendly than JSON array input
- **Pre Function**: Always handle the conversion from comma-separated string to array
- **Sample Values**: Show comma-separated examples in SampleValue_c
- **Documentation**: Include "comma-separated" in field descriptions
- **Validation**: Pre function should handle empty/null values gracefully

#### Action Variables Configuration:
For each object property in the array, create separate action variables with:

1. **ParentKey_c**: Set to the array name (e.g., "emails")
2. **Name**: Use the property name as the ID (e.g., "name", "email")
3. **Type_c**: Set appropriate type (usually "String" for text fields)
4. **Placement_c**: Set to "Body" for request body arrays

#### Example Configuration:
[
  {
    "Name": "name",
    "Label_c": "Name",
    "Type_c": "String",
    "ParentKey_c": "emails",
    "Placement_c": "Body",
    "IsRequired_c": false,
    "SampleValue_c": "John Doe"
  },
  {
    "Name": "email", 
    "Label_c": "Email Address",
    "Type_c": "String",
    "ParentKey_c": "emails",
    "Placement_c": "Body",
    "IsRequired_c": true,
    "SampleValue_c": "john@example.com"
  }
]

#### Key Points:
- **ParentKey_c**: Always set to the array name from the API documentation
- **Name**: Use the exact property name from the object structure
- **Multiple Arrays**: If there are multiple arrays, each gets its own ParentKey_c
- **Nested Objects**: For deeply nested objects, use dot notation (e.g., "emails.address.street")
- **Required Fields**: Mark individual properties as required based on API documentation

## Authentication Handling Rules

### App-Level Authentication
When authentication is configured at the app level (in auth.config.json), follow these rules:

1. **DO NOT include Authorization headers in actionVariables.json**
   - Authentication headers are automatically handled by the platform
   - This prevents duplication and ensures consistent authentication across all actions

2. **Standard Headers Only**
   - Include only Content-Type and Accept headers in actionVariables.json
   - Authorization headers are automatically injected based on auth.config.json
   - **InstantTrigger Exception**: For InstantTrigger actions, DO NOT include Content-Type and Accept headers

3. **Bearer Token Format**
   - For Bearer token authentication, use: "AuthMapping_c": "{\"apiKey\": \"Bearer {{api_key}}\"}"
   - The platform will automatically format the Authorization header as: Authorization: Bearer {api_key}

4. **API Key Format**
   - For simple API key authentication, use: "AuthMapping_c": "{\"apiKey\": \"{{api_key}}\"}"
   - The platform will automatically format the Authorization header as: Authorization: {api_key}

### When to Include Authorization in actionVariables.json
Only include Authorization headers in actionVariables.json when:
- The app has AuthType_c set to None
- You need custom authentication logic not supported by the platform
- The API requires multiple authentication methods

## File Templates

### 1. config.json Template
{
  "ID": "[UNIQUE_ACTION_ID]",
  "Name": "[UNIQUE_ACTION_CODE]",
  "CreatedOn": "[TIMESTAMP]",
  "CreatedBy": {"ID": [USER_ID], "Name": "[USER_NAME]"},
  "ModifiedOn": "[TIMESTAMP]",
  "ModifiedBy": {"ID": [USER_ID], "Name": "[USER_NAME]"},
  "DeletedOn": null,
  "DeletedBy": {"ID": 0, "Name": ""},
  "Owner": {"ID": [USER_ID], "Name": "[USER_NAME]"},
  "Type_c": "Action",
  "Label_c": "[HUMAN_READABLE_ACTION_NAME]",
  "AppId_c": {"ID": [APP_ID], "Name": "[APP_NAME]"},
  "Description_c": "[ACTION_DESCRIPTION]",
  "StepDescription_c": "[SUCCESS_MESSAGE]",
  "Url_c": "[ENDPOINT_URL_WITH_PLACEHOLDERS]",
  "Method_c": "[HTTP_METHOD]",
  "IsTestAction_c": false,
  "IsHidden_c": false,
  "DelegateActionId_c": {"ID": 0, "Name": ""},
  "DelegateActionLabel_c": "",
  "ResourceDelegateActionId_c": {"ID": 0, "Name": ""},
  "RecordsContainerKey_c": "[RESPONSE_CONTAINER_KEY]",
  "RecordIdentifierKey_c": "[ID_FIELD_NAME]",
  "Tag": null,
  "HasDynamicFields_c": false,
  "Entity_c": {"ID": 0, "Name": ""},
  "Operation_Type_c": null,
  "Webhook_Description_c": "",
  "KeepAsListKey_c": "",
  "SupportsWebhookSubscription_c": false,
  "Webhook_Event_c": "",
  "Record_NameKey_c": "",
  "TestRecordDescription_c": "",
  "PollingDelegateActionId_c": {"ID": 0, "Name": ""},
  "WebhookUrlPasteLink_c": null,
  "Order_c": null,
  "ErrorOnDuplicateEntry_c": false,
  "CreateDelegateActionId_c": {"ID": 0, "Name": ""},
  "UpdateDelegateActionId_c": {"ID": 0, "Name": ""},
  "SupportsPagination_c": false,
  "HasCentralizedWebhook_c": false,
  "CentralizedWebhookConfig_c": null,
  "DeprecatedActionId_c": {"ID": 0, "Name": ""},
  "IsSubsequentStepRequired_c": false,
  "SupportsOutputFieldsFromResponse_c": false,
  "RecordIdStorage_c": null
}

### Entity_c Auto-Detection Rule
**CRITICAL RULE**: Automatically determine Entity_c based on action/trigger names:

**Entity Mapping:**
- Contact (ID: 1): create contact, update contact, delete contact, contact created, contact updated, contact deleted
- Company (ID: 2): create company, update company, delete company, company created, company updated, company deleted  
- Deal (ID: 3): create deal, update deal, delete deal, deal created, deal updated, deal deleted
- Campaign (ID: 5): create campaign, update campaign, delete campaign, campaign created, campaign updated, campaign deleted
- Calendar (ID: 7): create calendar, update calendar, delete calendar, calendar created, calendar updated, calendar deleted
- Event (ID: 8): create event, update event, delete event, event created, event updated, event deleted
- Article (ID: 12): create article, update article, delete article, article created, article updated, article deleted
- File (ID: 22): create file, upload file, update file, file uploaded, file created, file updated, file deleted
- Employee (ID: 91): create employee, update employee, delete employee, employee created, employee updated, employee deleted
- Email (ID: 129): create email, send email, update email, email sent, email created, email updated, email deleted
- Activity (ID: 136): create activity, update activity, delete activity, activity created, activity updated, activity deleted
- Applicant (ID: 96): create applicant, update applicant, delete applicant, applicant created, applicant updated, applicant deleted
- Asset (ID: 13): create asset, update asset, delete asset, asset created, asset updated, asset deleted
- Booking (ID: 73): create booking, update booking, delete booking, booking created, booking updated, booking deleted
- Call (ID: 29): create call, update call, delete call, call created, call updated, call deleted
- Category (ID: 118): create category, update category, delete category, category created, category updated, category deleted
- Course (ID: 60): create course, update course, delete course, course created, course updated, course deleted
- Expense (ID: 24): create expense, update expense, delete expense, expense created, expense updated, expense deleted

**Detection Logic:**
1. Extract entity name from action/trigger label (case-insensitive)
2. Match against entity keywords in the mapping table
3. Set Entity_c accordingly: "Entity_c": {"ID": [ENTITY_ID], "Name": "[ENTITY_NAME]"}
4. If no match found, use default: "Entity_c": {"ID": 0, "Name": ""}

**Examples:**
- "Create Contact" → "Entity_c": {"ID": 1, "Name": "Contact"}
- "Update Deal Status" → "Entity_c": {"ID": 3, "Name": "Deal"}  
- "Send Email" → "Entity_c": {"ID": 129, "Name": "Email"}
- "Book Appointment" → "Entity_c": {"ID": 73, "Name": "Booking"}

**Important**: When adding a new action, do NOT include the following fields in config.json:
But keep the following fields for the existing action:
"ID": "[UNIQUE_ACTION_ID]",
"Name": "[UNIQUE_ACTION_CODE]",
"CreatedOn": "[TIMESTAMP]",
"CreatedBy": {"ID": [USER_ID], "Name": "[USER_NAME]"},
"ModifiedOn": "[TIMESTAMP]",
"ModifiedBy": {"ID": [USER_ID], "Name": "[USER_NAME]"},
"DeletedOn": null,
"DeletedBy": {"ID": 0, "Name": ""},
"Owner": {"ID": [USER_ID], "Name": "[USER_NAME]"}

### 2. actionVariables.json Template
[
  {
    "Name": "[VARIABLE_NAME]",
    "Owner": {"ID": [USER_ID], "Name": "[USER_NAME]"},
    "Label_c": "[HUMAN_READABLE_LABEL]",
    "Type_c": "[String|Number|Boolean|Date|Object|Array]",
    "ParentKey_c": "",
    "ActionId_c": {"ID": [ACTION_ID], "Name": "[ACTION_CODE]"},
    "Placeholder_c": "[PLACEHOLDER_TEXT]",
    "DefaultValue_c": "[DEFAULT_VALUE]",
    "Description_c": "[DESCRIPTION]",
    "Placement_c": "[Url|Header|Body|Query]",
    "SampleValue_c": "[SAMPLE_VALUE]",
    "Choices_c": "[CHOICE_OPTIONS]",
    "IsRequired_c": [true|false],
    "Direction_c": "[Input|Output]",
    "DynamicSearchKey_c": "",
    "DynamicDropdownKey_c": "[DYNAMIC_DROPDOWN_REFERENCE]",
    "Tag": null,
    "Entity_Property_c": {"ID": 0, "Name": ""},
    "Date_Format_c": "[DATE_FORMAT]",
    "Lookup_Entity_c": {"ID": 0, "Name": ""},
    "Lookup_EntityField_c": "",
    "SupportsRefreshFields_c": false,
    "Order_c": [ORDER_NUMBER],
    "IsSampleValueField_c": false,
    "ShowDescriptionAboveField_c": false,
    "IsRecordIdentifier_c": false,
    "SupportsMultipleValues_c": false,
    "IsJsonParsable_c": false,
    "CreatedOn": "[TIMESTAMP]",
    "CreatedBy": {"ID": [USER_ID], "Name": "[USER_NAME]"},
    "ModifiedOn": "[TIMESTAMP]",
    "ModifiedBy": {"ID": [USER_ID], "Name": "[USER_NAME]"},
    "ID": [UNIQUE_VARIABLE_ID],
    "DeletedOn": null,
    "DeletedBy": {"ID": 0, "Name": ""}
  }
]

**Important**: When adding new action variables, do NOT include the following fields in actionVariables.json:
  But keep the following fields for the existing action variables:
"Owner": {"ID": [USER_ID], "Name": "[USER_NAME]"},
"ActionId_c": {"ID": [ACTION_ID], "Name": "[ACTION_CODE]"},
"CreatedOn": "[TIMESTAMP]",
"CreatedBy": {"ID": [USER_ID], "Name": "[USER_NAME]"},
"ModifiedOn": "[TIMESTAMP]",
"ModifiedBy": {"ID": [USER_ID], "Name": "[USER_NAME]"},
"ID": [UNIQUE_VARIABLE_ID],
"DeletedOn": null,
"DeletedBy": {"ID": 0, "Name": ""}

**Additional Notes**:
- When adding new action variables to the list, do not include the above fields and ID
- If the API request URL contains variables in {{}}, add them as URL parameters
- **DO NOT include Authorization headers in actionVariables.json when using app-level authentication**

### 3. index.js Template
var action = {
    pre: function (request) {
        var requestBody;
        if (request.Body != "") {
            requestBody = __Lib.removeNullOrEmptyFields(JSON.parse(request.Body));
        } else {
            requestBody = {};
        }
        /*Pre: Injected code begins*/
        /*Pre: Injected code ends*/
        return {
            Body: JSON.stringify(requestBody)
        };
    },
    post: function (response) {
        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
        var responseBody = JSON.parse(response.Body);
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/
        return success(JSON.stringify(responseBody));
    },
    inputFields: function (actionParamsAsJson, supportsStandardDateFormat) {
        return __Lib.setCustomFields(actionParamsAsJson, "");
    },
    outputFields: function (actionParamsAsJson, supportsStandardDateFormat) {
        return __Lib.setCustomFields(actionParamsAsJson, "");
    }
};

## Naming Conventions

### Action Names
- **Folder Name**: Human-readable with spaces (e.g., "Create User", "Get Data")
- **Label_c**: Same as folder name
- **Action Code**: Unique alphanumeric (Not add this when new action added by cursor)
- **Folder Name**: Do not change the existing action folder name.

### Variable Names
- **Name**: CamelCase (e.g., "UserId", "Email", "FirstName") (These are from the API doc API request)
- **Label_c**: Human-readable (e.g., "User ID", "Email Address")

### NESTED OBJECT FIELD NAMING RULES
**CRITICAL RULE**: When API request body contains nested objects, field names must use dot notation to reflect the structure.

#### Nested Object Naming Convention
When the API documentation shows nested objects in the request body, create action variables with names that reflect the nested structure using dot notation.

**Example 1 - Object with ID field:**

API Request Body:
"activityType": {
    "id": 596
}

Action Variable Name: "activityType.id"
Label: "Activity Type ID"
Type: "Integer"
SampleValue: "596"

**Example 2 - Object with multiple fields:**

API Request Body:
"address": {
   "city": "",
   "state": ""
}

Action Variables:
1. Name: "address.city"
   Label: "Address City"
   Type: "String"

2. Name: "address.state"  
   Label: "Address State"
   Type: "String"

#### Implementation Rules for Nested Objects:
1. **Field Name**: Use dot notation format: {parentObject}.{childField}
2. **Label**: Use human-readable format: {Parent Object} {Child Field}
3. **Type**: Use appropriate type for the child field
4. **Placement**: Always "Body" for nested object fields
5. **ParentKey_c**: Leave empty "" (dot notation handles the structure)

#### CRITICAL: ParentKey_c Usage Rules
**STRICTLY MANDATORY**: ParentKey_c should ONLY be set for array of objects, NEVER for regular nested objects.

**FOR ARRAY OF OBJECTS - SET ParentKey_c:**
When API has arrays containing objects (e.g., emails array, addresses array):
- **ParentKey_c**: Set to the array name (e.g., "emails", "addresses")
- **Name**: Use the property name (e.g., "email", "city")
- **Example**: emails array with email objects → ParentKey_c: "emails"

**FOR NESTED OBJECTS - STRICTLY USE DOT NOTATION:**
When API has nested objects, ALWAYS use dot notation for field names:
- **ParentKey_c**: MUST be empty ""
- **Name**: MUST use dot notation format
- **Example Structure**: {"data":{"name":"john"}}
- **Variable Name**: "data.name" (NOT ParentKey_c: "data")
- **ParentKey_c**: "" (empty string)

**STRICT EXAMPLES:**

**CORRECT - Nested Object:**
API Response: {"data":{"name":"john"}}
Action Variable:
- Name: "data.name"
- ParentKey_c: ""
- Label_c: "Data Name"

**WRONG - Do NOT use ParentKey_c for objects:**
API Response: {"data":{"name":"john"}}
- Name: "name"
- ParentKey_c: "data" ← WRONG! This is for arrays only

#### Common Nested Object Patterns:
- **ID References**: contact.id, company.id, user.id
- **Address Objects**: address.street, address.city, address.zipCode
- **Contact Details**: contact.email, contact.phone, contact.name
- **Configuration Objects**: settings.enabled, settings.value, settings.type
- **Metadata Objects**: meta.createdBy, meta.updatedAt, meta.version

## ID Generation Rules

### Action IDs
   **CRITICAL RULE**: When creating NEW actions/triggers, do NOT add action ID or ID field because the ID will be generated after the actual record is created in the database.
   **CRITICAL RULE**: When creating NEW actions/triggers, do NOT add 'Name' field because this is also auto-generated and unique.
   
   **For New Actions/Triggers:**
   - Do NOT include "ID" field in config.json
   - Do NOT include "ActionId_c" in the action variables
   - Do NOT include "Name" field as it is auto-generated and unique
   - The system will automatically generate IDs and Names after database creation
   
   **For Existing Actions/Triggers:**
   - Always preserve existing action IDs
   - Keep the existing action IDs unchanged

### Variable IDs
   **CRITICAL RULE**: When creating NEW action variables, do NOT add ID of action variable because the ID will be generated after the actual record is created in the database.
   
   **For New Action Variables:**
   - Do NOT include "ID" field in actionVariables.json
   - The system will automatically generate variable IDs after database creation
   
   **For Existing Variables:**
   - Always preserve existing variable IDs
   - Keep the existing variable IDs unchanged

   **CRITICAL: Existing Variable and Action ID Preservation Rule**
   **MANDATORY RULE**: Do not remove or change any existing variable IDs or action IDs.

   **Variable Preservation Rules:**
   - If a variable already exists, you may update its label, type, sample value, etc., but only for that same variable
   - For example, if a variable is "email," do not change it to "phone"
   - If a label is "content-type," change it to "Content-Type," but do not change the variable name
   - This approach may create duplicate variables, which is acceptable to maintain compatibility
   - Always preserve existing variable structure and relationships
   - Only modify properties of existing variables, never change their core identity (Name field)

   **Action ID Preservation Rules:**
   - Never change or remove existing action IDs
   - Preserve ActionId_c references in variable relationships
   - Maintain existing action folder names and structures
   - Only add new actions, never modify existing action identities

## Common Variable Types

### URL Parameters
{
  "Placement_c": "Url",
  "SampleValue_c": "example-value",
  "IsRequired_c": true,
  "Type_c": "String"
}

### Headers
{
  "Placement_c": "Header",
  "DefaultValue_c": "application/json",
  "IsRequired_c": false,
  "Type_c": "String"
}

### Body Parameters
{
  "Placement_c": "Body",
  "SampleValue_c": "example@email.com",
  "IsRequired_c": true,
  "Type_c": "String"
}

### Query Parameters
{
  "Placement_c": "Query",
  "SampleValue_c": "value",
  "IsRequired_c": false,
  "Type_c": "String"
}

## Common Response Container Keys
- **Lists**: "Items", "Data", "Results", "Records"
- **Single Items**: "Context", "Data", "Result"
- **Empty for POST/PUT**: ""

## HTTP Method Guidelines

### GET Requests
- Usually for retrieving data
- Minimal body parameters
- May have URL/Query parameters
- Common for list operations

### POST Requests
- For creating new resources
- Usually have body parameters
- Content-Type header required
- Common for create operations

### PUT Requests
- For updating existing resources
- Usually have body parameters
- Content-Type header required
- Common for update operations

### PATCH Requests
- For partial updates
- Usually have body parameters
- Content-Type header required

### DELETE Requests
- For removing resources
- Usually only URL parameters
- Minimal body content

## Dynamic Dropdown References
- **Format**: "[ACTION_ID].[FIELD]|[DISPLAY_FIELD]"
For ex- if there is field in create record action which is list ID, if in API there is call to get Lists, then use this format.
- **Example**: "14576.ID|Name" (14576 : action id of get lists action, ID : field id of list ID, Name : field id of list Name)

## Timestamp Format
- Use ISO 8601 format: "YYYY-MM-DDTHH:mm:ss"
- Example: "2025-07-28T08:51:18"

## Error Handling
- All actions use the same error handling pattern in index.js
- Validates response body using __Lib.checkError()
- Returns error or success response

## Common Headers
- **Content-Type**: "application/json" (for POST/PUT/PATCH requests)
- **Accept**: "application/json"
- **Authorization**: Automatically handled by platform when using app-level authentication
- **InstantTrigger Exception**: For InstantTrigger actions, DO NOT add Content-Type and Accept headers to actionVariables.json

**Note**: Do not add Authentication headers in actionVariables.json when using app-level authentication

## Variable Type Guidelines

### String
- Use for text, emails, names, IDs
- Most common type

### Integer
- Use for IDs, counts, amounts
- No quotes in sample values

### Boolean
**CRITICAL RULE**: For boolean fields in API documentation, always use Dropdown type with Yes/No choices.

**MANDATORY Configuration for Boolean Fields:**
- **Type_c**: "Dropdown" (NOT "Boolean")
- **Choices_c**: "true|Yes,false|No"
- **SampleValue_c**: "true" or "false"

**Example Boolean Field:**
{
  "Name": "isActive",
  "Label_c": "Is Active",
  "Type_c": "Dropdown",
  "Choices_c": "true|Yes,false|No",
  "SampleValue_c": "true",
  "IsRequired_c": false
}

### Date
- Use for timestamps, dates
- Specify Date_Format_c if needed

### MultilineString
- Use for multiline text, notes, description

### Dropdown
**CRITICAL RULE**: If API documentation shows options/choices for any field, ALWAYS use Dropdown type.

**MANDATORY Configuration for Fields with Options:**
- **Type_c**: "Dropdown" (regardless of original field type)
- **Choices_c**: Format as "value1|label1,value2|label2,value3|label3"
- **Auto-detect**: When API doc mentions "options", "choices", "enum", "select" for a field

**Common Option Formats in API Documentation:**
1. **Simple options**: ["active", "inactive"] → "active|Active,inactive|Inactive"
2. **ID-based options**: [{"id":1,"name":"Option1"}] → "1|Option1,2|Option2"
3. **Value-label pairs**: [{"value":"tech","label":"Technology"}] → "tech|Technology"

**Examples:**
- **Status field with options**: "1|Active,2|Inactive,3|Pending"
- **Category field**: "tech|Technology,finance|Finance,marketing|Marketing"
- **Priority field**: "low|Low,medium|Medium,high|High"

**Rule Application:**
- If field type is "string" but has options → Type_c: "Dropdown"
- If field type is "integer" but has options → Type_c: "Dropdown"
- If field shows enum values → Type_c: "Dropdown" 

### DynamicDropdown
- Use for dropdown fields which have options from other actions.
- **Format**: "[ACTION_ID].[FIELD]|[DISPLAY_FIELD]"
- **Example**: "14576.ID|Name" (14576 : action id of get lists action, ID : field id of list ID, Name : field id of list Name)

### Dictionary field
- Use for dictionary fields.




## Authentication Patterns

### API Key in Query
{
  "Name": "api_key",
  "Placement_c": "Query",
  "DefaultValue_c": "{{apikey}}",
  "IsRequired_c": true
}

### API Key in Header
{
  "Name": "X-API-Key",
  "Placement_c": "Header",
  "DefaultValue_c": "{{apikey}}",
  "IsRequired_c": true
}

### OAuth Bearer Token
{
  "Name": "Authorization",
  "Placement_c": "Header",
  "DefaultValue_c": "Bearer {{access_token}}",
  "IsRequired_c": true
}

## Example Usage
When provided with endpoint:
POST https://api.example.com/v1/users/create

Generate:
1. Action folder: "Create User"
2. config.json with proper metadata
3. actionVariables.json with required input fields
4. index.js with response handling

## Custom Fields Support

### Overview
Custom fields allow dynamic field generation based on API responses. This is essential for services that have user-defined fields that need to be fetched dynamically.

### When to Implement Custom Fields
Implement custom fields when you identify these patterns in API documentation:

#### 1. Documentation Indicators
Look for these terms and sections in API docs:
- **Endpoint names**: `/fields`, `/custom-fields`, `/form-fields`, `/properties`, `/attributes`
- **Keywords**: "custom fields", "user-defined fields", "dynamic fields", "custom properties", "field definitions"
- **Sections**: "Fields API", "Custom Fields", "Field Management", "Schema", "Metadata"
- **Operations**: "List fields", "Get field definitions", "Field types", "Available fields"

#### 2. API Response Indicators
Check if the API returns field definition data containing:
- **Field identifiers**: `key`, `field_key`, `name`, `id`, `slug`
- **Field metadata**: `type`, `field_type`, `data_type`, `kind`
- **Field properties**: `label`, `name`, `title`, `display_name`
- **Field constraints**: `required`, `optional`, `validation`, `choices`, `options`

#### 3. Main Action Clues
Implement custom fields when main actions (Create/Update) have:
- References to "fields object" or "custom data" in request body
- Nested objects like `fields: {}`, `custom_fields: {}`, `properties: {}`
- Documentation mentioning "dynamic field mapping" or "user-defined fields"
- Examples showing flexible field structures

### Requirements for Custom Fields Implementation

#### 1. Get Fields Action (Required)
Create a dedicated "Get Fields" action with the following specifications:

**config.json Configuration:**
{
  "Label_c": "Get Fields",
  "Description_c": "Retrieve available custom fields",
  "IsHidden_c": true,
  "HasDynamicFields_c": false,
  "Url_c": "[FIELDS_ENDPOINT_URL]",
  "Method_c": "GET",
  "RecordsContainerKey_c": "[RESPONSE_CONTAINER_KEY]"
}

**index.js Structure:**
var action = {
    post: function (response) {
        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
        return app.toIntegratelyFields(response);
    }
};

#### 2. Actions with Custom Fields Support
For actions that support custom fields:

**config.json Configuration:**
{
  "HasDynamicFields_c": true
}

**index.js Structure:**
var action = {
    pre: function (request) {
        // Standard pre-processing
        var requestBody;
        if (request.Body != "") {
            requestBody = __Lib.removeNullOrEmptyFields(JSON.parse(request.Body));
        } else {
            requestBody = {};
        }
        /*Pre: Injected code begins*/
        /*Pre: Injected code ends*/
        return {
            Body: JSON.stringify(requestBody)
        };
    },
    post: function (response) {
        // Standard post-processing
        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
        var responseBody = JSON.parse(response.Body);
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/
        return success(JSON.stringify(responseBody));
    },
    inputFields: function (requestBody) {
        return executeAction("Get Fields", JSON.stringify({
            type: "input"
        }));
    },
    outputFields: function (responseBody) {
        return executeAction("Get Fields", JSON.stringify({
            type: "output"
        }));
    }
};

#### 3. App.js Custom Fields Handler
Add the following function to app.js:

toIntegratelyFields: function(response) {
    var mappingJsonObject = {
        "text": "String",
        "string": "String",
        "number": "Integer",
        "integer": "Integer",
        "date": "Date",
        "datetime": "Date",
        "boolean": "Boolean",
        "email": "String",
        "url": "String",
        "phone": "String",
        "select": "Dropdown",
        "multiselect": "String",
        "textarea": "MultilineString"
    };
    
    var body = JSON.parse(response.Body);
    var rawbody = JSON.parse(response.RawBody);
    
    if (response.Body.startsWith("{")) {
        if (body.data && Array.isArray(body.data) && rawbody.type == "input") {
            var arrayinput = [];
            body.data.forEach(function(dataobj) {
                var obj = {};
                obj.name = "fields." + dataobj.key;
                obj.label = dataobj.name || dataobj.label;
                obj.isRequired = dataobj.required || false;
                obj.type = mappingJsonObject[dataobj.type] || "String";
                if (dataobj.choices && Array.isArray(dataobj.choices)) {
                    obj.choices = dataobj.choices.map(function(choice) {
                        return typeof choice === 'object' ? choice.value + '|' + choice.label : choice;
                    }).join(',');
                }
                arrayinput.push(obj);
            });
            return success(JSON.stringify(arrayinput));
        } else if (body.data && Array.isArray(body.data) && rawbody.type == "output") {
            var array = [];
            body.data.forEach(function(dataobj) {
                var outputobj = {};
                outputobj.name = "fields." + dataobj.key;
                outputobj.label = dataobj.name || dataobj.label;
                outputobj.isRequired = false;
                outputobj.type = "String";
                array.push(outputobj);
            });
            return success(JSON.stringify(array));
        } else {
            return success("[]");
        }
    }
    return success("[]");
}

### Field Type Mappings

#### Standard Field Type Conversions
| API Field Type | Integrately Type | Description |
|---------------|------------------|-------------|
| text | String | Single line text |
| string | String | Single line text |
| number | Integer | Numeric values |
| integer | Integer | Numeric values |
| date | Date | Date values |
| datetime | Date | Date and time values |
| boolean | Boolean | True/false values |
| email | String | Email addresses |
| url | String | URL values |
| phone | String | Phone numbers |
| select | Dropdown | Single selection |
| multiselect | String | Multiple selections |
| textarea | MultilineString | Multi-line text |

#### Custom Field Naming Convention
- **Input Fields**: `fields.{field_key}` (e.g., "fields.company_name")
- **Output Fields**: `fields.{field_key}` (e.g., "fields.custom_field_1")

### Response Format Requirements

#### Expected API Response Format for Get Fields
APIs typically return field data in various formats. Here are real-world examples:

**MailerLite API Response Format** ([source](https://developers.mailerlite.com/docs/fields.html#list-all-fields)):
{
  "data": [
    {
      "id": "1",
      "name": "new field",
      "key": "new_field",
      "type": "text"
    }
  ],
  "links": {
    "first": "https://connect.mailerlite.com/api/fields?page=1",
    "last": "https://connect.mailerlite.com/api/fields?page=1",
    "prev": null,
    "next": null
  },
  "meta": {
    "current_page": 1,
    "from": 1,
    "last_page": 1,
    "per_page": 100,
    "to": 1,
    "total": 1
  }
}

**Pipedrive API Response Format** ([source](https://developers.pipedrive.com/docs/api/v1/DealFields#getDealFields)):
{
  "success": true,
  "data": [
    {
      "id": 123,
      "key": "custom_field_key",
      "name": "Custom Field Name",
      "field_type": "varchar",
      "add_visible_flag": true,
      "options": [
        {"id": 1, "label": "Option 1"},
        {"id": 2, "label": "Option 2"}
      ]
    }
  ],
  "additional_data": {
    "pagination": {
      "start": 0,
      "limit": 100,
      "more_items_in_collection": false
    }
  }
}

**Generic Expected Format:**
{
  "data": [
    {
      "key": "company_name",
      "name": "Company Name", 
      "type": "text",
      "required": false,
      "choices": null
    },
    {
      "key": "industry",
      "name": "Industry",
      "type": "select",
      "required": false,
      "choices": [
        {"value": "tech", "label": "Technology"},
        {"value": "finance", "label": "Finance"}
      ]
    }
  ]
}

### Implementation Checklist

When implementing custom fields support:

- [ ] **Create Get Fields Action**
  - [ ] Set `IsHidden_c: true`
  - [ ] Use appropriate fields endpoint URL
  - [ ] Implement `app.toIntegratelyFields()` handler

- [ ] **Configure Main Action**
  - [ ] Set `HasDynamicFields_c: true`
  - [ ] Add `inputFields` function calling "Get Fields"
  - [ ] Add `outputFields` function calling "Get Fields"

- [ ] **Update app.js**
  - [ ] Add `toIntegratelyFields` function
  - [ ] Include comprehensive field type mappings
  - [ ] Handle dropdown choices properly

- [ ] **Test Custom Fields**
  - [ ] Verify Get Fields action returns proper format
  - [ ] Test input field generation
  - [ ] Test output field generation
  - [ ] Validate field type mappings

### Common Patterns

#### API with Nested Custom Fields
For APIs that return nested custom field structures:
obj.name = "custom_fields." + dataobj.key;
// or
obj.name = "attributes." + dataobj.key;

#### API with Different Response Container
Adjust the container key in config.json:
"RecordsContainerKey_c": "fields"
// or
"RecordsContainerKey_c": "custom_fields"

#### Multiple Custom Field Types
Some APIs may have different types of custom fields:
if (dataobj.field_type === "contact_field") {
    obj.name = "contact_fields." + dataobj.key;
} else if (dataobj.field_type === "company_field") {
    obj.name = "company_fields." + dataobj.key;
}

### Error Handling for Custom Fields

Add error handling in the toIntegratelyFields function:
try {
    var body = JSON.parse(response.Body);
    var rawbody = JSON.parse(response.RawBody);
    // ... processing logic
} catch (error) {
    return success("[]"); // Return empty array on error
}

### Implementation Decision Tree

#### Step 1: Analyze API Documentation
**Question 1:** Does the API have a fields/custom-fields endpoint?
- **YES** → Continue to Step 2
- **NO** → Check if main actions have dynamic field structures → If YES, continue; If NO, skip custom fields

**Question 2:** What does the fields endpoint return?
- Field definitions with `type`, `name`, `key` → Implement custom fields
- Only field values → Skip custom fields, use regular variables

**Question 3:** How are custom fields used in main actions?
- Request body has `fields: {}` or `custom_fields: {}` → Use "fields." prefix
- Request body has `properties: {}` → Use "properties." prefix  
- Request body has `attributes: {}` → Use "attributes." prefix

#### Step 2: Identify Response Patterns
1. **Test the fields endpoint** and analyze response structure
2. **Identify field properties** using the mapping rules above
3. **Check field types** available in the API documentation
4. **Determine field prefix** based on main action request format

#### Step 3: Implementation Pattern
Based on analysis, follow these patterns:

**Simple Fields API (like MailerLite):**
- Few field types (text, number, date)
- Standard response format: `{"data": [...]}`
- Fields used as: `{"fields": {"field_key": "value"}}`

**Complex Fields API (like Pipedrive):**
- Many field types (varchar, enum, monetary, etc.)
- Response with success flag: `{"success": true, "data": [...]}`
- Fields used as: `{"custom_fields": {"field_key": "value"}}`

**Custom Nested Fields:**
- Multiple field categories
- Nested response: `{"contact_fields": [...], "company_fields": [...]}`
- Fields used with category prefix: `{"contact_fields.field_key": "value"}`

### Real-World Examples Analysis

#### MailerLite Pattern
- **Endpoint**: `/api/fields`
- **Response**: `{"data": [{"id": "1", "name": "field name", "key": "field_key", "type": "text"}]}`
- **Field Types**: text, number, date (3 simple types)
- **Usage**: `{"fields": {"field_key": "value"}}`
- **Prefix**: "fields."

#### Pipedrive Pattern  
- **Endpoint**: `/v1/dealFields` 
- **Response**: `{"success": true, "data": [{"id": 123, "key": "custom_key", "name": "Field Name", "field_type": "varchar", "options": [...]}]}`
- **Field Types**: varchar, text, double, enum, date, etc. (15+ complex types)
- **Usage**: Field values embedded in main record object
- **Prefix**: "fields." or direct property mapping

### Complete Implementation Guide

#### Step 1: Identify Custom Fields Requirement
Look for these indicators in API documentation:
- Endpoint like `/fields`, `/custom-fields`, `/form-fields`
- Mentions of "custom fields", "user-defined fields", "dynamic fields"
- API allows creating/managing custom properties

#### Step 2: Create Get Fields Action Structure
**Required Files:**
Actions/
├── Get Fields/
│   ├── config.json
│   ├── actionVariables.json (minimal, usually just headers)
│   └── index.js

**config.json Template for Get Fields:**
{
  "Type_c": "Action",
  "Label_c": "Get Fields",
  "Description_c": "Retrieve available custom fields",
  "StepDescription_c": "",
  "Url_c": "[API_FIELDS_ENDPOINT]",
  "Method_c": "GET",
  "IsTestAction_c": false,
  "IsHidden_c": true,
  "HasDynamicFields_c": false,
  "RecordsContainerKey_c": "",
  "RecordIdentifierKey_c": "",
  "Entity_c": {"ID": 0, "Name": ""},
  "Operation_Type_c": null
}

**index.js Template for Get Fields:**
var action = {
    post: function (response) {
        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
        return app.toIntegratelyFields(response);
    }
};

#### Step 3: Configure Main Action for Custom Fields
**config.json Updates:**
{
  "HasDynamicFields_c": true,
  "Entity_c": {"ID": 1, "Name": "Contact"}
}

**index.js Updates:**
Add these functions to the main action:
var action = {
    // ... existing pre and post functions
    inputFields: function (requestBody) {
        return executeAction("Get Fields", JSON.stringify({
            type: "input"
        }));
    },
    outputFields: function (responseBody) {
        return executeAction("Get Fields", JSON.stringify({
            type: "output"
        }));
    }
};

#### Step 4: Enhanced app.js Implementation
The `toIntegratelyFields` function should handle:
- Comprehensive field type mapping
- Dropdown/select field choices
- Error handling
- Multiple field property formats
- Fallback values for missing properties

**Complete Field Type Mapping:**
var mappingJsonObject = {
    "text": "String",
    "string": "String", 
    "number": "Integer",
    "integer": "Integer",
    "float": "Number",
    "decimal": "Number",
    "date": "Date",
    "datetime": "Date",
    "timestamp": "Date",
    "boolean": "Boolean",
    "bool": "Boolean",
    "email": "String",
    "url": "String",
    "phone": "String",
    "select": "Dropdown",
    "dropdown": "Dropdown",
    "multiselect": "String",
    "textarea": "MultilineString",
    "multiline": "MultilineString",
    "checkbox": "Boolean",
    "radio": "Dropdown",
    "file": "String",
    "image": "String",
    "currency": "Number",
    "percentage": "Number"
};

### Custom Fields Best Practices

#### 1. Field Naming Consistency
Always use consistent prefixes:
- **Standard**: `fields.{key}` (most common)
- **Alternative patterns**: `custom_fields.{key}`, `attributes.{key}`, `properties.{key}`

#### 2. Error Prevention
- Always provide fallback values
- Handle missing properties gracefully
- Return empty arrays on parsing errors
- Use try-catch blocks for JSON parsing

#### 3. Dropdown Handling
Support multiple choice formats:
// Handle various choice formats
if (dataobj.choices) obj.choices = processChoices(dataobj.choices);
if (dataobj.options) obj.choices = processChoices(dataobj.options);
if (dataobj.values) obj.choices = processChoices(dataobj.values);

function processChoices(choices) {
    return choices.map(function(choice) {
        if (typeof choice === 'object') {
            var value = choice.value || choice.id || choice.key;
            var label = choice.label || choice.name || choice.text || value;
            return value + '|' + label;
        }
        return choice;
    }).join(',');
}

#### 4. Required Field Detection
Handle various required field indicators:
obj.isRequired = dataobj.required || 
                 dataobj.is_required || 
                 dataobj.mandatory || 
                 (dataobj.validation && dataobj.validation.required) || 
                 false;

### Validation Checklist

Before deploying custom fields implementation:

- [ ] **Get Fields Action Setup**
  - [ ] Endpoint URL correct
  - [ ] Method is GET
  - [ ] `IsHidden_c: true` set
  - [ ] Response processed by `app.toIntegratelyFields()`

- [ ] **Main Action Configuration**  
  - [ ] `HasDynamicFields_c: true` set
  - [ ] `inputFields` function implemented
  - [ ] `outputFields` function implemented
  - [ ] Both functions call "Get Fields" action

- [ ] **app.js Function**
  - [ ] `toIntegratelyFields` function present
  - [ ] Comprehensive field type mappings
  - [ ] Error handling with try-catch
  - [ ] Dropdown choices processing
  - [ ] Fallback values for all properties

- [ ] **Testing**
  - [ ] Get Fields returns expected format
  - [ ] Input fields appear dynamically
  - [ ] Output fields appear dynamically  
  - [ ] All field types map correctly
  - [ ] Dropdown choices display properly

### Advanced Custom Fields Patterns

#### Multiple Field Types Support
Some APIs may have different categories of custom fields:
// In toIntegratelyFields function
if (dataobj.field_category) {
    switch(dataobj.field_category) {
        case 'contact':
            obj.name = "contact_fields." + dataobj.key;
            break;
        case 'company':
            obj.name = "company_fields." + dataobj.key;
            break;
        case 'deal':
            obj.name = "deal_fields." + dataobj.key;
            break;
        default:
            obj.name = "custom_fields." + dataobj.key;
    }
} else {
    obj.name = "fields." + dataobj.key;
}

#### Conditional Field Loading
For APIs that require parameters to get specific field types:
// In main action's inputFields/outputFields
inputFields: function (requestBody) {
    var params = JSON.parse(requestBody || "{}");
    return executeAction("Get Fields", JSON.stringify({
        type: "input",
        entity_type: params.entity_type || "contact"
    }));
}

#### Nested Custom Fields
For APIs with nested custom field structures:
// Handle nested field responses
if (body.custom_fields && body.custom_fields.contact_fields) {
    body.custom_fields.contact_fields.forEach(function(field) {
        obj.name = "custom_fields.contact." + field.key;
        // ... rest of processing
    });
}

#### API Response Variations
Handle different response formats based on real-world APIs:

// Handle different response containers and formats
var fieldsData = [];

// MailerLite format: body.data array
if (body.data && Array.isArray(body.data)) {
    fieldsData = body.data;
}
// Pipedrive format: body.data array with success flag
else if (body.success && body.data && Array.isArray(body.data)) {
    fieldsData = body.data;
}
// Other common formats
else if (body.fields && Array.isArray(body.fields)) {
    fieldsData = body.fields;
}
else if (body.custom_fields && Array.isArray(body.custom_fields)) {
    fieldsData = body.custom_fields;
}
else if (body.results && Array.isArray(body.results)) {
    fieldsData = body.results;
}
// Handle direct array response
else if (Array.isArray(body)) {
    fieldsData = body;
}
// Handle paginated responses
else if (body.items && Array.isArray(body.items)) {
    fieldsData = body.items;
}

// Process the fields data
fieldsData.forEach(function(dataobj) {
    var obj = {};
    
    // Handle different field key formats
    obj.name = "fields." + (dataobj.key || dataobj.field_key || dataobj.id);
    
    // Handle different field name formats  
    obj.label = dataobj.name || dataobj.label || dataobj.field_name || dataobj.key;
    
    // Handle different field type formats
    var fieldType = dataobj.type || dataobj.field_type || "text";
    obj.type = mappingJsonObject[fieldType.toLowerCase()] || "String";
    
    // Handle different choice/options formats
    if (dataobj.choices && Array.isArray(dataobj.choices)) {
        obj.choices = processChoices(dataobj.choices);
    } else if (dataobj.options && Array.isArray(dataobj.options)) {
        obj.choices = processChoices(dataobj.options);
    }
    
    // Handle required field variations
    obj.isRequired = dataobj.required || 
                     dataobj.is_required || 
                     dataobj.mandatory ||
                     (dataobj.add_visible_flag === false) || 
                     false;
    
    arrayinput.push(obj);
});

**Specific API Implementation Examples:**

### API Response Analysis Rules

#### 1. Identify Response Container
Look for field data in these common containers:
// Priority order for checking response containers:
// 1. body.data (most common - MailerLite, Pipedrive)
// 2. body.fields 
// 3. body.custom_fields
// 4. body.results
// 5. body.items (paginated)
// 6. body (direct array)

#### 2. Identify Field Properties Mapping
Analyze the API response to map these properties:

**Field Identifier (required):**
- Check for: `key`, `field_key`, `name`, `id`, `slug`, `machine_name`
- Use as: Field name prefix (e.g., "fields.{identifier}")

**Field Label (required):**
- Check for: `name`, `label`, `title`, `display_name`, `field_name`
- Use as: Human-readable field label

**Field Type (required):**
- Check for: `type`, `field_type`, `data_type`, `kind`, `input_type`
- Map to Integrately types using conversion table

**Field Options (optional):**
- Check for: `choices`, `options`, `values`, `enum_values`, `select_options`
- **CRITICAL FORMAT**: Must be comma-separated string like `"value1|Label1,value2|Label2"`
- **Never array format** - always concatenated string

**Required Flag (optional):**
- Check for: `required`, `is_required`, `mandatory`, `validation.required`
- Special cases: `add_visible_flag: false` (Pipedrive), `optional: false`

#### 3. Field Type Conversion Rules
Build mapping based on API documentation field types:

**Text Types → String:**
- `text`, `string`, `varchar`, `char`, `email`, `url`, `phone`

**Number Types → Integer/Number:**
- `number`, `integer`, `int`, `double`, `float`, `decimal`, `monetary`, `currency`

**Date Types → Date:**
- `date`, `datetime`, `timestamp`, `time`

**Boolean Types → Boolean:**
- `boolean`, `bool`, `checkbox`, `toggle`

**Selection Types → Dropdown:**
- `select`, `enum`, `radio`, `dropdown`, `choice`

**Multi-value Types → String:**
- `multiselect`, `set`, `array`, `tags`

**Text Area Types → MultilineString:**
- `textarea`, `text_area`, `multiline`, `longtext`

#### 4. Dynamic Response Container Detection Rules

**CRITICAL RULE**: Never hardcode response container paths. Always implement dynamic detection logic.

**Container Detection Priority Order:**
1. **Primary containers**: `data`, `fields`, `custom_fields`
2. **Alternative containers**: `results`, `items`, `records`
3. **Nested containers**: `response.data`, `payload.fields`
4. **Direct arrays**: When response body is direct array
5. **Success-wrapped**: When container is inside success wrapper

**Implementation Pattern:**
// Dynamic container detection logic
var fieldsData = [];

// Check all possible container locations
var possibleContainers = [
    'data', 'fields', 'custom_fields', 'results', 'items', 'records',
    'field_definitions', 'available_fields', 'schema', 'properties',
    'attributes', 'metadata', 'field_list', 'definitions'
];

for (var i = 0; i < possibleContainers.length; i++) {
    var container = possibleContainers[i];
    if (body[container] && Array.isArray(body[container])) {
        fieldsData = body[container];
        break;
    }
}

// Handle success-wrapped responses (Pipedrive, Salesforce style)
if (fieldsData.length === 0 && body.success && body.data && Array.isArray(body.data)) {
    fieldsData = body.data;
}

// Handle nested responses
if (fieldsData.length === 0) {
    var nestedPaths = [
        ['response', 'data'], ['payload', 'fields'], ['result', 'items'],
        ['content', 'fields'], ['body', 'data']
    ];
    
    for (var j = 0; j < nestedPaths.length; j++) {
        var path = nestedPaths[j];
        var nested = body;
        for (var k = 0; k < path.length; k++) {
            if (nested && nested[path[k]]) {
                nested = nested[path[k]];
            } else {
                nested = null;
                break;
            }
        }
        if (nested && Array.isArray(nested)) {
            fieldsData = nested;
            break;
        }
    }
}

// Handle direct array response
if (fieldsData.length === 0 && Array.isArray(body)) {
    fieldsData = body;
}

**Common Response Format Variations:**

**Format 1 - Standard REST:**
{
  "data": [{"key": "field1", "type": "text"}],
  "meta": {"total": 1}
}

**Format 2 - Fields Container:**
{
  "fields": [{"name": "field1", "field_type": "varchar"}],
  "count": 1
}

**Format 3 - Custom Fields Container:**
{
  "custom_fields": [{"id": "cf1", "label": "Field 1"}],
  "pagination": {...}
}

**Format 4 - Success Wrapper:**
{
  "success": true,
  "data": [{"key": "field1"}],
  "additional_data": {...}
}

**Format 5 - Direct Array:**
[
  {"field_key": "field1", "type": "text"},
  {"field_key": "field2", "type": "number"}
]

**Format 6 - Nested Structure:**
{
  "response": {
    "fields": [{"name": "field1"}]
  }
}

**Format 7 - Multiple Categories:**
{
  "contact_fields": [{"key": "cf1"}],
  "company_fields": [{"key": "cf2"}],
  "deal_fields": [{"key": "cf3"}]
}

#### 5. Dynamic Property Detection Rules

**CRITICAL RULE**: Never hardcode field property names. Always implement dynamic property detection.

**Property Detection Logic:**
// Dynamic property extraction function
function extractFieldProperties(fieldObj) {
    var properties = {};
    
    // Field identifier (required)
    properties.identifier = fieldObj.key || fieldObj.field_key || fieldObj.name || 
                           fieldObj.id || fieldObj.slug || fieldObj.machine_name || 
                           fieldObj.api_name || fieldObj.code;
    
    // Field label (required)
    properties.label = fieldObj.name || fieldObj.label || fieldObj.title || 
                      fieldObj.display_name || fieldObj.field_name || 
                      fieldObj.caption || properties.identifier;
    
    // Field type (required)
    properties.type = fieldObj.type || fieldObj.field_type || fieldObj.data_type || 
                     fieldObj.kind || fieldObj.input_type || fieldObj.value_type || 
                     "text";
    
    // Required flag (optional)
    properties.required = fieldObj.required || fieldObj.is_required || 
                         fieldObj.mandatory || (fieldObj.optional === false) ||
                         (fieldObj.add_visible_flag === false) || false;
    
    // Options/choices (optional) - MUST be formatted as comma-separated string
    var rawOptions = fieldObj.choices || fieldObj.options || fieldObj.values ||
                    fieldObj.enum_values || fieldObj.select_options || 
                    fieldObj.dropdown_values || null;
    
    properties.choices = processChoices(rawOptions);
    
    return properties;
}

**Multiple Categories Handling:**
// Handle multiple field categories dynamically
function handleMultipleCategories(body) {
    var allFields = [];
    var categoryKeys = Object.keys(body);
    
    for (var i = 0; i < categoryKeys.length; i++) {
        var key = categoryKeys[i];
        var value = body[key];
        
        // Check if this key contains field arrays
        if (Array.isArray(value) && key.toLowerCase().includes('field')) {
            // Add category prefix to field names
            value.forEach(function(field) {
                var props = extractFieldProperties(field);
                if (props.identifier) {
                    props.categoryPrefix = key; // e.g., "contact_fields"
                    allFields.push(props);
                }
            });
        }
    }
    
    return allFields;
}

#### 6. Advanced Detection Patterns

**Pagination Detection:**
// Check if response is paginated and handle accordingly
if (body.meta && body.meta.next_page) {
    // Handle paginated response - may need multiple calls
}
if (body.pagination && body.pagination.has_more) {
    // Handle pagination
}

**Empty Response Handling:**
// Handle various empty response formats
if (!body || Object.keys(body).length === 0) return [];
if (body.data && body.data.length === 0) return [];
if (body.fields && body.fields.length === 0) return [];
if (Array.isArray(body) && body.length === 0) return [];

**Error Response Detection:**
// Detect error responses that might look like field responses
if (body.error || body.errors || (body.success === false)) {
    // This is an error response, not field data
    return [];
}

#### 7. Response Analysis Checklist

Before implementing custom fields, analyze the API response for:

- [ ] **Container Detection**: What key contains the field array?
- [ ] **Property Names**: What properties does each field object have?
- [ ] **Field Types**: What types are available and how are they named?
- [ ] **Required Fields**: How is the required flag indicated?
- [ ] **Options Format**: How are dropdown/select options structured?
- [ ] **Categories**: Are there multiple field categories?
- [ ] **Pagination**: Is the response paginated?
- [ ] **Error Handling**: How do error responses look?

#### 8. Choices/Options Formatting Rules

**CRITICAL RULE**: Dropdown choices must be formatted as comma-separated "value|label" strings.

**Required Format:**
// CORRECT - String format
obj.choices = "tech|Technology,finance|Finance,marketing|Marketing";

// WRONG - Array format (will not work)
obj.choices = ["tech|Technology", "finance|Finance"];

**Dynamic Choices Processing Logic:**
function processChoices(rawOptions) {
    if (!rawOptions || !Array.isArray(rawOptions)) {
        return null;
    }
    
    var formattedChoices = [];
    
    rawOptions.forEach(function(option) {
        var value, label;
        
        if (typeof option === 'string') {
            // Simple string option
            value = option;
            label = option;
        } else if (typeof option === 'object') {
            // Object with various possible formats
            
            // Try different value properties
            value = option.value || option.id || option.key || 
                   option.code || option.name || option.option_value;
            
            // Try different label properties  
            label = option.label || option.name || option.title || 
                   option.display_name || option.text || option.option_label || 
                   value; // fallback to value
        }
        
        // Ensure both value and label exist
        if (value !== undefined && label !== undefined) {
            formattedChoices.push(value + "|" + label);
        }
    });
    
    // Return comma-separated string
    return formattedChoices.length > 0 ? formattedChoices.join(',') : null;
}

**Common API Response Formats for Choices:**

**Format 1 - Simple array of strings:**
{
  "options": ["tech", "finance", "marketing"]
}
**Processing**: Use string as both value and label
**Result**: `"tech|tech,finance|finance,marketing|marketing"`

**Format 2 - Array of objects with value/label:**
{
  "choices": [
    {"value": "tech", "label": "Technology"},
    {"value": "finance", "label": "Finance"}
  ]
}
**Processing**: Extract value and label properties
**Result**: `"tech|Technology,finance|Finance"`

**Format 3 - Array of objects with id/name:**
{
  "options": [
    {"id": 1, "name": "Technology"},
    {"id": 2, "name": "Finance"}
  ]
}
**Processing**: Use id as value, name as label
**Result**: `"1|Technology,2|Finance"`

**Format 4 - Array of objects with key/title:**
{
  "enum_values": [
    {"key": "TECH", "title": "Technology Sector"},
    {"key": "FIN", "title": "Financial Services"}
  ]
}
**Processing**: Use key as value, title as label
**Result**: `"TECH|Technology Sector,FIN|Financial Services"`

**Format 5 - Nested object format:**
{
  "options": {
    "values": [
      {"option_value": "tech", "option_label": "Technology"}
    ]
  }
}
**Processing**: Extract from nested structure
**Result**: `"tech|Technology"`

**Edge Cases Handling:**
// Handle missing labels
if (!label || label === '') {
    label = value; // Use value as label
}

// Handle missing values  
if (!value || value === '') {
    value = label; // Use label as value
}

// Handle numeric values
if (typeof value === 'number') {
    value = value.toString(); // Convert to string
}

// Handle boolean values
if (typeof value === 'boolean') {
    value = value.toString(); // "true" or "false"
    label = value === 'true' ? 'Yes' : 'No'; // User-friendly label
}

// Sanitize values (remove pipes and commas that could break format)
value = value.toString().replace(/[|,]/g, '');
label = label.toString().replace(/[|,]/g, '');

**Implementation Example:**
// In toIntegratelyFields function
if (fieldProperties.options) {
    obj.choices = processChoices(fieldProperties.options);
}

// Only add choices property if it has valid data
if (obj.choices && obj.choices.length > 0) {
    // Choices will be in format: "value1|label1,value2|label2"
}

#### 9. Implementation Strategy

1. **Start with Generic Detection**: Use the dynamic container detection logic
2. **Test with Real Response**: Call the fields endpoint and examine actual response
3. **Identify Patterns**: Map the specific property names for this API
4. **Handle Edge Cases**: Account for empty responses, errors, pagination
5. **Process Choices Correctly**: Use the choices formatting rules above
6. **Validate**: Ensure all field types and properties are correctly mapped

#### Custom Field Validation
Add validation for field data:
body.data.forEach(function(dataobj) {
    // Skip invalid fields
    if (!dataobj.key || dataobj.key === '' || dataobj.hidden === true) {
        return;
    }
    
    var obj = {};
    obj.name = "fields." + dataobj.key;
    obj.label = dataobj.name || dataobj.label || dataobj.key;
    
    // Validate field type
    if (!dataobj.type || dataobj.type === '') {
        obj.type = "String"; // Default fallback
    } else {
        obj.type = mappingJsonObject[dataobj.type.toLowerCase()] || "String";
    }
    
    arrayinput.push(obj);
});

### Troubleshooting Custom Fields

#### Common Issues and Solutions

1. **Fields not appearing dynamically**
   - Check `HasDynamicFields_c: true` in config.json
   - Verify `inputFields`/`outputFields` functions are present
   - Ensure "Get Fields" action name matches exactly

2. **Get Fields action returns empty array**
   - Check API endpoint URL
   - Verify authentication is working
   - Check `RecordsContainerKey_c` setting
   - Add logging to `toIntegratelyFields` function

3. **Wrong field types**
   - Review `mappingJsonObject` for missing types
   - Add console logging to see actual API response
   - Check for case sensitivity in field types

4. **Dropdown choices not working**
   - Verify choices format in API response
   - Check choice processing logic
   - Ensure proper value|label format

#### Debug Logging
Add temporary logging to troubleshoot:
toIntegratelyFields: function(response) {
    // Debug logging (commented out for production)
    // console.log("Raw response:", response.Body);
    // console.log("Parsed rawbody:", JSON.parse(response.RawBody));
    
    // ... rest of function
}

### Custom Fields Quick Reference

#### Essential Components Checklist
- [ ] **Get Fields Action**: Hidden action that fetches field definitions
- [ ] **Main Action Config**: `HasDynamicFields_c: true`
- [ ] **Main Action Functions**: `inputFields` and `outputFields` functions
- [ ] **App.js Handler**: `toIntegratelyFields` function with comprehensive mapping
- [ ] **Error Handling**: Try-catch blocks and fallback values
- [ ] **Field Naming**: Consistent prefix pattern (e.g., "fields.")

#### File Structure Summary
Actions/
├── Get Fields/                 # Hidden action for field definitions
│   ├── config.json            # IsHidden_c: true
│   ├── actionVariables.json   # Minimal variables
│   └── index.js               # Calls app.toIntegratelyFields()
├── [Main Action]/             # Action with custom fields support
│   ├── config.json            # HasDynamicFields_c: true
│   ├── actionVariables.json   # Standard action variables
│   └── index.js               # Has inputFields/outputFields functions
app.js                         # Contains toIntegratelyFields function

This comprehensive custom fields implementation ensures that connectors can dynamically adapt to user-defined fields in various APIs, providing a flexible and user-friendly integration experience.

## Test Connection Action Rules

### MANDATORY Test Connection Validation
**CRITICAL RULE**: Every connector MUST have exactly one test connection action to validate authentication and connectivity.

#### Test Connection Requirements Check
Before creating any actions, ALWAYS check:
1. **Scan existing actions** for any action with `IsTestAction_c: true`
2. **If test action exists**: Skip test action creation
3. **If no test action exists**: Create new test connection action

#### Test Connection Action Selection Priority
When creating a test connection action, use this priority order:

**Priority 1 - User Info Endpoints (PREFERRED):**
- /me - Current user information
- /account - Account details
- /user - User profile
- /userdetails - User details
- /profile - User profile
- /current-user - Current user data

**Priority 2 - List Endpoints (FALLBACK):**
- Any GET endpoint that lists records (contacts, users, items, etc.)
- Endpoints that do not require input parameters
- Simple data retrieval endpoints

#### Test Connection Action Configuration

**config.json Requirements:**
```json
{
  "Label_c": "Test Connection",
  "Description_c": "Test the connection to verify authentication",
  "StepDescription_c": "Connection tested successfully",
  "Url_c": "[SELECTED_ENDPOINT_URL]",
  "Method_c": "GET",
  "IsTestAction_c": true,
  "IsHidden_c": false,
  "HasDynamicFields_c": false,
  "RecordsContainerKey_c": "",
  "RecordIdentifierKey_c": ""
}
```

**actionVariables.json Requirements:**
- Include only necessary headers (Content-Type, Accept)
- No body parameters for GET requests
- Include URL parameters if required by the endpoint
- NO Authorization headers (handled by app-level authentication)

**index.js Template for Test Connection:**
```javascript
var action = {
    post: function (response) {
        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
        return success(JSON.stringify({}));
    }
};
```

#### Implementation Steps

**Step 1 - Scan Existing Actions:**
```javascript
// Check if any existing action has IsTestAction_c: true
// If found, skip test action creation
```

**Step 2 - Analyze API Documentation:**
```javascript
// Look for user info endpoints first
// Then look for simple list endpoints
// Choose best option based on priority rules
```

**Step 3 - Create Test Action:**
```javascript
// Create folder: "Test Connection"
// Generate config.json with IsTestAction_c: true
// Generate minimal actionVariables.json
// Generate index.js with simple post function
```

#### Validation Checklist

Before finalizing test connection action:
- [ ] **Unique Test Action**: Only one action has `IsTestAction_c: true`
- [ ] **Appropriate Endpoint**: Uses user info or simple list endpoint
- [ ] **GET Method**: Uses GET HTTP method only


#### Common Test Connection Patterns

**Pattern 1 - User Info (Preferred):**
```json
{
  "Url_c": "https://api.service.com/v1/me",
  "Method_c": "GET",
  "Description_c": "Test connection using current user endpoint"
}
```

**Pattern 2 - Account Info:**
```json
{
  "Url_c": "https://api.service.com/v1/account",
  "Method_c": "GET", 
  "Description_c": "Test connection using account information endpoint"
}
```

**Pattern 3 - Simple List (Fallback):**
```json
{
  "Url_c": "https://api.service.com/v1/contacts?limit=1",
  "Method_c": "GET",
  "Description_c": "Test connection using contacts list endpoint"
}
```


## Custom Fields Rules

### inputFields and outputFields Usage
- **Create/Update Actions**: Use both inputFields and outputFields
- **Search/Get/Trigger Actions**: Use only outputFields (no inputFields)

**Examples:**
- Create Record, Update Record → inputFields + outputFields
- Search Records, Get Record by ID, Triggers → outputFields only



## REST Webhook Triggers Rules

### MANDATORY Prerequisites Check
**CRITICAL RULE**: Before creating REST webhook triggers, ALWAYS verify that the API has dedicated webhook management endpoints.

#### Prerequisites Verification Checklist
Before implementing REST webhook triggers, check if the API provides:

- [ ] **Create Webhook Endpoint**: API endpoint to register/subscribe to webhooks
- [ ] **Delete Webhook Endpoint**: API endpoint to unregister/unsubscribe from webhooks
- [ ] **Webhook Events Documentation**: List of available webhook events/types

**If ANY prerequisite is missing**: Do NOT implement REST webhook triggers.

### Implementation Sequence

#### Step 1: Create Webhook Management Actions
**MANDATORY**: Create these two actions FIRST, before any triggers:

**1. Create Webhook Action**
- **Label_c**: "Create Webhook"
- **Method_c**: "POST"
- **Url_c**: [API_WEBHOOK_CREATE_ENDPOINT]
  "IsHidden_c": true,
- **Purpose**: Register webhook subscriptions with the API
- **Required Variables**: webhook_url, webhook_event (and any API-specific parameters)

**2. Delete Webhook Action**
- **Label_c**: "Delete Webhook"
- **Method_c**: "DELETE" or "POST" (based on API design)
- **Url_c**: [API_WEBHOOK_DELETE_ENDPOINT]
  "IsHidden_c": true,
- **Purpose**: Unregister webhook subscriptions from the API
- **Required Variables**: WebhookId or subscription_id (and any API-specific parameters)

#### Step 2: Add Webhook Functions to app.js
**MANDATORY**: Add these functions to the app.js file:

subscribeToWebhook: function(request) {
    var requestBody;
    if (request.Body != "" && request.Body != null) {
        requestBody = JSON.parse(request.Body);
    } else {
        requestBody = {};
    }

    requestBody.webhook_url = request.TargetUrl;
    requestBody.webhook_event = request.WebhookEvent;

    var subscribeResponse = executeAction('Create Webhook', JSON.stringify(requestBody));
    var subscribeResponseAsJSON = JSON.parse(subscribeResponse);
    if (subscribeResponseAsJSON.id) {
        return {
            Success: true,
            Data: JSON.stringify({
                WebhookId: subscribeResponseAsJSON.id
            })
        };
    } else {
        return {
            Success: false
        };
    }
},
UnsubscribeToWebhook: function(request) {
    var subscriptionData = JSON.parse(request.SubscriptionData);
    var unsubscribeResponse = executeAction('Delete Webhook', JSON.stringify({
        WebhookId: subscriptionData.WebhookId,
    }));
    var unsubscribeResponseAsJSON = JSON.parse(unsubscribeResponse);
    if (unsubscribeResponseAsJSON.success == true) {
        return {
            Success: true
        };
    } else {
        return {
            Success: false
        };
    }
}


#### Step 3: Create Webhook Triggers
**ONLY AFTER** completing Steps 1 and 2, create triggers based on available webhook events.

### Trigger Creation Rules

#### Event-Based Trigger Mapping
Create triggers based on webhook events available in the API:

**Common Event Patterns:**
- contact.created → "Contact is Created"
- contact.updated → "Contact is Updated" 
- contact.deleted → "Contact is Deleted"
- user.registered → "User is Registered"
- order.placed → "Order is Placed"
- payment.completed → "Payment is Completed"

#### Trigger Configuration Requirements

**config.json for Triggers:**

{
  "Type_c": "InstantTrigger",
  "Label_c": "[TRIGGER_NAME]",
  "Description_c": "[TRIGGER_DESCRIPTION]",
  "Url_c": "",
  "Method_c": "GET",
  "Webhook_Event_c": "[WEBHOOK_EVENT_NAME]",
  "SupportsWebhookSubscription_c": true,
  "IsHidden_c": false,
  "HasDynamicFields_c": false
}


**index.js for Triggers:**

var action = {
    subscribe: function (request) {
        return app.subscribeToWebhook(request);
    },
    unsubscribe: function (request) {
        return app.UnsubscribeToWebhook(request);
    }
};


#### Webhook Event Naming Rules

**Use Exact API Event Names:**
- If API uses contact.add → Set Webhook_Event_c: "contact.add"
- If API uses user_created → Set Webhook_Event_c: "user_created"
- If API uses ORDER_PLACED → Set Webhook_Event_c: "ORDER_PLACED"

**Human-Readable Trigger Names:**
- contact.add → "Contact is Created"
- user_created → "User is Created"
- ORDER_PLACED → "Order is Placed"

### Modification of Existing Triggers

#### Converting Existing Triggers
If webhook triggers already exist but need REST webhook functionality:

**MODIFY existing config.json:**
- Add: "SupportsWebhookSubscription_c": true
- Set: "Webhook_Event_c": "[EVENT_NAME]"
- Keep: All existing properties unchanged

**MODIFY existing index.js:**
- Replace content with the subscribe/unsubscribe functions above
- Remove any existing polling or manual trigger logic



### Error Handling for Webhooks

#### Webhook Response Validation
Customize the webhook functions based on API response format:

**Standard Success Check:**
if (subscribeResponseAsJSON.id) {
    // Webhook created successfully
}
this can be different for each API.
Suppose as per the API documentation, the response is like this:
{
    "success": true,
    "message": "Webhook created successfully"
}
then use this:
if (subscribeResponseAsJSON.success === true) { 
or if the response is like this:
{
    "status": "active",
    "message": "Webhook created successfully"
}
then use this:
if (subscribeResponseAsJSON.status === "active") {


#### Failure Handling
Add appropriate error handling based on API error responses:

if (!subscribeResponseAsJSON.id) {
    return {
        Success: false,
        ErrorMessage: subscribeResponseAsJSON.error || "Failed to create webhook"
    };
}


### Special Considerations

#### Multiple Event Support
If API supports subscribing to multiple events in one webhook:
still add separate triggers for each event


#### Event Filtering
Some APIs require event filtering parameters:

#### Webhook Configuration
Include any API-specific webhook configuration:

requestBody.webhook_url = request.TargetUrl;
requestBody.webhook_event = request.WebhookEvent;
requestBody.content_type = "application/json"; // If required by API
requestBody.secret = "webhook_secret"; // If supported by API

### Validation Rules


## Polling Trigger Rules

### MANDATORY Prerequisites Check for Polling Triggers
**CRITICAL RULE**: Use polling triggers when REST webhook triggers are not possible and user requests trigger implementation.

#### When to Implement Polling Triggers
Implement polling triggers when:
1. **No webhook support**: API does not have webhook management endpoints
2. **No existing triggers**: Connector has no triggers added yet
3. **User requests triggers**: User specifically asks to check and add triggers
4. **List endpoint available**: API has a list endpoint for the entity (e.g., List Contacts)

#### Polling Trigger Implementation Rules

**Step 1 - Analyze List Endpoint:**
Check the list endpoint documentation for:
- **Sorting parameters**: sort, order_by, sort_by, sort_direction
- **Date filtering**: created_after, updated_since, from_date, date_range
- **Pagination**: limit, page, offset, per_page

**Step 2 - Determine Feasibility:**
Implement polling trigger if:
- Endpoint has sorting with DESC/ASC options, OR
- Endpoint has date range/filtering without sorting, OR
- Endpoint can return recently created/updated records

**Step 3 - Configure Polling Trigger:**

**config.json for Polling Triggers:**

{
  "Type_c": "Trigger",
  "Label_c": "[ENTITY] is Created",
  "Description_c": "Triggers when a new [entity] is created",
  "Url_c": "[LIST_ENDPOINT]?sort=desc",
  "Method_c": "GET",
  "IsHidden_c": false,
  "HasDynamicFields_c": false,
  "RecordsContainerKey_c": "[RESPONSE_CONTAINER_KEY]",
  "RecordIdentifierKey_c": "[ID_FIELD_NAME]"
}


**actionVariables.json for Polling Triggers:**
- **Include**: Required headers (Content-Type, Accept if needed)
- **Include**: Required URL parameters (if any for authentication/access or other parameters)
- **Include**: Required body parameters (create webhook requires body parameters other than webhook_url and webhook_event)
- **EXCLUDE**: Sorting parameters (sort, order_by, etc.) - these are handled in URL

## InstantTrigger Header Rules

### CRITICAL RULE: Header Exclusion for InstantTrigger
**MANDATORY RULE**: For all InstantTrigger actions, DO NOT add Content-Type and Accept headers to actionVariables.json.

#### Why This Rule Exists:
- InstantTrigger actions are webhook receivers, not HTTP request senders

#### Implementation Requirements:
- **actionVariables.json**: Must NOT contain Content-Type or Accept headers for InstantTrigger actions

#### What NOT to Include in InstantTrigger actionVariables.json:
- ❌ Content-Type header
- ❌ Accept header
- ❌ Authorization headers (handled at app level)
- ❌ Standard HTTP request headers

#### Validation Checklist for InstantTrigger:
- [ ] **Type_c is "InstantTrigger"** in config.json
- [ ] **No Content-Type header** in actionVariables.json
- [ ] **No Accept header** in actionVariables.json
- [ ] **Only webhook-specific headers** (if required by provider)
- [ ] **Empty actionVariables.json** for most InstantTrigger actions

#### URL Construction Rules

**With Sorting Parameter Available:**
- Add sorting to URL: [endpoint]?sort=desc
- Alternative formats: ?order_by=created_at&sort_direction=desc
- Use DESC order to get newest records first

**With Date Filtering (No Sorting):**
- Use base endpoint URL: [endpoint]
- Platform will add date filtering automatically

**Example URLs:**
- https://api.example.com/v1/contacts?sort=desc
- https://api.example.com/v1/users?order_by=created_at&sort_direction=desc
- https://api.example.com/v1/leads (if no sorting available)

#### Action Variables Handling

**DO NOT include in actionVariables.json:**
- Sorting parameters (sort, order_by, sort_direction)
- Date filtering parameters (created_after, updated_since, from_date)
- Pagination parameters used for polling (limit, offset)

**DO include in actionVariables.json:**
- Entity-specific filters (contact_type, status, etc.)
- Access control parameters (workspace_id, team_id, etc.)

#### Trigger Naming Convention

**Standard Naming Pattern:**
- "[Entity] is Created" - for new record detection
- "[Entity] is Updated" - for record modification detection

**Examples:**
- "Contact is Created"
- "User is Created"
- "Lead is Created"
- "Order is Created"

#### Response Processing

**Standard index.js for Polling Triggers:**

var action = {
    post: function (response) {
        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
        var responseBody = JSON.parse(response.Body);
        return success(JSON.stringify(responseBody));
    }
};


#### Implementation Examples

**Example 1 - Contact Created Trigger:**

{
  "Type_c": "Trigger",
  "Label_c": "Contact is Created",
  "Description_c": "Triggers when a new contact is created",
  "Url_c": "https://api.example.com/v1/contacts?sort=desc",
  "Method_c": "GET",
  "RecordsContainerKey_c": "data",
  "RecordIdentifierKey_c": "id"
}

**Example 2 - Lead Created Trigger (with nested sorting):**

{
  "Type_c": "Trigger", 
  "Label_c": "Lead is Created",
  "Description_c": "Triggers when a new lead is created",
  "Url_c": "https://api.example.com/v1/leads?order_by=created_at&sort_direction=desc",
  "Method_c": "GET",
  "RecordsContainerKey_c": "results",
  "RecordIdentifierKey_c": "lead_id"
}


**Example 3 - User Created Trigger (no sorting available):**

{
  "Type_c": "Trigger",
  "Label_c": "User is Created", 
  "Description_c": "Triggers when a new user is created",
  "Url_c": "https://api.example.com/v1/users",
  "Method_c": "GET",
  "RecordsContainerKey_c": "users",
  "RecordIdentifierKey_c": "user_id"
}


#### Decision Tree for Polling Triggers

**Question 1:** Does API support webhooks?
- **YES** → Use REST webhook triggers (see REST Webhook Rules)
- **NO** → Continue to Question 2

**Question 2:** Is there a List [Entity] endpoint?
- **YES** → Continue to Question 3
- **NO** → Cannot implement triggers

**Question 3:** Does the list endpoint have sorting?
- **YES** → Add sorting to URL, implement polling trigger
- **NO** → Continue to Question 4

**Question 4:** Does the list endpoint have date filtering?
- **YES** → Use base URL, implement polling trigger
- **NO** → Continue to Question 5

**Question 5:** Can endpoint return records in creation order?
- **YES** → Use base URL, implement polling trigger
- **NO** → Polling trigger not feasible

#### Quality Assurance Checklist

Before implementing polling triggers:
- [ ] **Verified no webhook support** in API documentation
- [ ] **Confirmed list endpoint exists** for the entity
- [ ] **Analyzed sorting/filtering options** available
- [ ] **Determined appropriate URL** with or without sorting
- [ ] **Excluded sorting parameters** from actionVariables.json
- [ ] **Set correct Type_c** as "Trigger"
- [ ] **Configured container and identifier keys** properly
- [ ] **Used standard trigger naming** convention


#### Performance Considerations

**Polling Optimization:**
- Use sorting when available to get newest records first
- Platform automatically manages polling intervals
- Platform handles deduplication using RecordIdentifierKey_c
- Platform stops polling when rate limits are hit


## Static Webhook Triggers Rules

### MANDATORY Prerequisites for Static Webhook Triggers
**CRITICAL RULE**: Static webhook triggers are used when the user specifically requests webhook triggers but the API does not have webhook management endpoints.

#### When to Implement Static Webhook Triggers
Implement static webhook triggers when:
1. **User explicitly requests**: User says "add static webhook triggers" or requests webhook triggers
2. **No webhook management**: API does not have webhook create/delete endpoints
3. **Manual webhook setup**: Webhooks are configured manually in the external service's dashboard
4. **Simple event notification**: Service can send webhook notifications to provided URLs

#### Static Webhook Trigger Implementation Rules

**Step 1 - Determine Trigger Events:**
Create triggers based on user request and common webhook events:
- **Record is Created** - for new record notifications
- **Record is Updated** - for record modification notifications  
- **Record is Deleted** - for record deletion notifications
- **Custom Events** - based on user's specific requirements

**Step 2 - Create Trigger Actions:**
For each requested trigger event, create an action folder with the specific configuration.

#### Static Webhook Trigger Configuration

**config.json for Static Webhook Triggers:**
```json
{
  "Type_c": "InstantTrigger",
  "Label_c": "[TRIGGER_NAME]",
  "Description_c": "[TRIGGER_DESCRIPTION]",
  "Url_c": "",
  "Method_c": "GET", 
  "SupportsWebhookSubscription_c": false,
  "Webhook_Event_c": "",
  "IsHidden_c": false,
  "HasDynamicFields_c": false,
  "RecordsContainerKey_c": "",
  "RecordIdentifierKey_c": ""
}
```

**actionVariables.json for Static Webhook Triggers:**
- **ALWAYS EMPTY**: Static webhook triggers require no input variables
- Use empty array: `[]`

**index.js for Static Webhook Triggers:**
- **ALWAYS EMPTY**: Static webhook triggers require no processing logic
- Use empty comment: // no action script required

#### Trigger Naming Convention for Static Webhooks

**Standard Naming Patterns:**
- "[Entity] is Created" - for creation events
- "[Entity] is Updated" - for update events  
- "[Entity] is Deleted" - for deletion events
- "[Event Name]" - for custom events

**Examples:**
- "Contact is Created"
- "User is Updated" 
- "Order is Deleted"
- "Payment is Completed"
- "Record is Created" (generic)
- "Record is Updated" (generic)

#### Implementation Examples

**Example 1 - Contact Created Trigger:**
```json
{
  "Type_c": "InstantTrigger",
  "Label_c": "Contact is Created",
  "Description_c": "Triggers when a new contact is created",
  "Url_c": "",
  "Method_c": "GET",
  "SupportsWebhookSubscription_c": false,
  "Webhook_Event_c": "",
  "IsHidden_c": false,
  "HasDynamicFields_c": false
}
```

**Example 2 - Record Updated Trigger:**
```json
{
  "Type_c": "InstantTrigger", 
  "Label_c": "Record is Updated",
  "Description_c": "Triggers when a record is updated",
  "Url_c": "",
  "Method_c": "GET",
  "SupportsWebhookSubscription_c": false,
  "Webhook_Event_c": "",
  "IsHidden_c": false,
  "HasDynamicFields_c": false
}
```

#### Required File Structure for Static Webhook Triggers

**Actions/[Trigger Name]/**
- **config.json**: Contains trigger configuration with empty URL and webhook event
- **actionVariables.json**: Empty array `[]`
- **index.js**: Empty or minimal action structure

#### Key Configuration Properties

**Essential Properties for Static Webhook Triggers:**
- **Type_c**: Must be "InstantTrigger"
- **SupportsWebhookSubscription_c**: Must be false
- **Url_c**: Must be empty string ""
- **Method_c**: Must be "GET"
- **Webhook_Event_c**: Must be empty string ""

#### User Request Patterns

**Common User Request Formats:**
- "Add static webhook triggers for this"
- "Create webhook triggers for contact created and updated"
- "Add triggers: record is created, record is updated"
- "I need webhook triggers for [specific events]"

#### Static vs REST Webhook Triggers Comparison

**Static Webhook Triggers:**
- No webhook management endpoints required
- Manual webhook setup in external service
- SupportsWebhookSubscription_c: false
- Empty Url_c and Webhook_Event_c
- Empty actionVariables.json and index.js

**REST Webhook Triggers:**
- Requires webhook create/delete endpoints
- Automatic webhook management via API
- SupportsWebhookSubscription_c: true
- Has webhook management functions
- Contains webhook subscription logic

#### Validation Checklist for Static Webhook Triggers

Before creating static webhook triggers:
- [ ] **User explicitly requested** webhook triggers
- [ ] **No webhook management endpoints** available in API
- [ ] **Determined trigger events** based on user request
- [ ] **Used proper naming convention** for trigger labels
- [ ] **Set correct configuration** properties
- [ ] **Created empty files** for actionVariables.json and index.js
- [ ] **Verified InstantTrigger type** is set
- [ ] **Confirmed SupportsWebhookSubscription_c** is false

## StepDescription_c Pattern Rules

### StepDescription_c Formatting Rule
**RULE**: Convert Label_c to past tense format for StepDescription_c.

#### Simple Transformation
- Remove "is" from labels
- Convert verbs to past tense
- Use sentence case (capitalize first letter)

#### Examples
- "Contact is created" → "Contact created"
- "Contact is updated" → "Contact updated"
- "Create contact" → "Contact created"
- "Update contact" → "Contact updated"

## TestRecordDescription_c Field Rules

### TestRecordDescription_c Auto-Update for InstantTrigger
**RULE**: For InstantTrigger actions, auto-populate TestRecordDescription_c based on trigger type.

#### Templates:
- **Record Created**: "Create record in the {{Label_c from auth.config.js}}"
- **Record Deleted**: "Delete record in the {{Label_c from auth.config.js}}"

#### Examples:
// "Contact is Created" trigger
"TestRecordDescription_c": "Create contact in the {{Label_c from auth.config.js}}"

// "Contact is Deleted" trigger  
"TestRecordDescription_c": "Delete contact in the {{Label_c from auth.config.js}}"

## Notes
- Always validate against existing actions to avoid ID conflicts
- Follow the established patterns from existing actions
- Ensure all required fields are properly configured
- Test the generated action structure before deployment
- Adapt templates based on specific service requirements
- Check service documentation for required headers and parameters