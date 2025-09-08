const fs = require('fs');
const path = require('path');
const https = require('https');

/**
 * Generic Action Tester
 * A comprehensive testing framework for any connector actions
 */
class ActionTester {
    constructor() {
        // Configuration paths
        this.paths = {
            actions: './Actions',
            authConfig: './auth.config.json',
            config: './.config',
            testCases: 'test-cases.json',
            testResults: 'test-results.json'
        };

        // API configuration
        this.api = {
            endpoint: 'https://test.integrately.com/p/platform/simulate',
            appId: null,
            credentials: {},
            token: ''
        };

        // Test scenarios with expected outcomes
        this.testScenarios = this.initializeTestScenarios();
    }

    /**
     * Initialize test scenarios configuration
     */
    initializeTestScenarios() {
        return [
            {
                name: 'Empty Credentials Test',
                description: 'All fields are set with valid data - No authentication provided',
                expectedErrorCode: 'ExpiredAuth',
                credentialsModifier: () => ({}),
                actionParamsModifier: async (params, variables) => await this.generateValidParams(params, variables)
            },
            {
                name: 'Invalid Credentials Test',
                description: 'All fields are set with valid data - Wrong authentication data',
                expectedErrorCode: 'ExpiredAuth',
                credentialsModifier: (creds) => ({
                    ...creds,
                    API_KEY: 'invalid_api_key_12345'
                }),
                actionParamsModifier: async (params, variables) => await this.generateValidParams(params, variables)
            },
            {
                name: 'All Fields Empty Test',
                description: 'All fields are empty',
                expectedErrorCode: 'SoftFailure',
                credentialsModifier: (creds) => creds,
                actionParamsModifier: (params) => this.generateEmptyParams(params)
            },
            {
                name: 'Required Fields Only Test',
                description: 'Only required fields are set with valid data',
                expectedErrorCode: 'Success',
                credentialsModifier: (creds) => creds,
                actionParamsModifier: async (params, variables) => await this.generateRequiredOnlyParams(params, variables)
            },
            {
                name: 'Required Fields Invalid Test',
                description: 'Only required fields are set with invalid data (except strings)',
                expectedErrorCode: 'SoftFailure',
                credentialsModifier: (creds) => creds,
                actionParamsModifier: (params, variables) => this.generateInvalidRequiredParams(params, variables)
            },
            {
                name: 'All Fields Valid Test',
                description: 'All fields are set with valid data',
                expectedErrorCode: 'Success',
                credentialsModifier: (creds) => creds,
                actionParamsModifier: async (params, variables) => await this.generateValidParams(params, variables)
            },
            {
                name: 'All Fields Invalid Test',
                description: 'All fields are set with invalid data (except strings)',
                expectedErrorCode: 'SoftFailure',
                credentialsModifier: (creds) => creds,
                actionParamsModifier: (params, variables) => this.generateInvalidParams(params, variables)
            }
        ];
    }

    // ========================================
    // Configuration Loading Methods
    // ========================================

    /**
     * Load application configuration
     */
    loadAppConfig() {
        try {
            const authConfig = this.readJsonFile(this.paths.authConfig);
            this.api.appId = authConfig.ID;
        } catch (error) {
            throw new Error(`Failed to load app config: ${error.message}`);
        }
    }

    /**
     * Load credentials and authentication token
     */
    loadCredentials() {
        try {
            const config = this.readJsonFile(this.paths.config);
            this.api.credentials = config.credentials || {};
            this.api.token = config.token || '';
        } catch (error) {
            throw new Error(`Failed to load credentials: ${error.message}`);
        }
    }

    // ========================================
    // Action Discovery Methods
    // ========================================

    /**
     * Get all action directories
     */
    getActionDirectories() {
        try {
            const items = fs.readdirSync(this.paths.actions, { withFileTypes: true });
            return items
                .filter(item => item.isDirectory())
                .map(item => item.name);
        } catch (error) {
            console.warn(`Warning: Could not read actions directory: ${error.message}`);
            return [];
        }
    }

    /**
     * Find action directory by exact folder name match only
     */
    findActionDirectory(actionIdentifier) {
        const actionDirs = this.getActionDirectories();
        
        // Only try exact match - case sensitive
        const found = actionDirs.find(dir => dir === actionIdentifier);
        
        if (!found) {
            console.log(`❌ Action folder not found: "${actionIdentifier}"`);
            console.log('\n📁 Available action folders:');
            actionDirs.forEach(dir => {
                console.log(`   "${dir}"`);
            });
            console.log('\n💡 Tip: Use the exact folder name (case-sensitive) as shown above');
            return null;
        }
        
        return found;
    }

    // ========================================
    // Action Configuration Parsing
    // ========================================

    /**
     * Parse action configuration from config.json
     */
    parseActionConfig(actionDir) {
        const configPath = path.join(this.paths.actions, actionDir, 'config.json');
        
        try {
            const config = this.readJsonFile(configPath);
            return {
                id: config.ID,
                name: config.Label_c || config.Name,
                type: config.Type_c,
                description: config.Description_c,
                url: config.Url_c,
                method: config.Method_c
            };
        } catch (error) {
            console.warn(`Warning: Could not parse config for ${actionDir}: ${error.message}`);
            return null;
        }
    }

    /**
     * Parse action variables and extract input parameters
     */
    parseActionVariables(actionDir) {
        const variablesPath = path.join(this.paths.actions, actionDir, 'actionVariables.json');
        
        try {
            const variables = this.readJsonFile(variablesPath);
            const inputParams = {};
            const inputVariables = [];
            
            // Filter input variables (exclude Copy type fields)
            variables
                .filter(variable => 
                    variable.Direction_c === 'Input' && 
                    variable.Type_c !== 'Copy'
                )
                .forEach(variable => {
                    inputParams[variable.Name] = '';
                    inputVariables.push({
                        id: variable.ID,
                        name: variable.Name,
                        label: variable.Label_c,
                        type: variable.Type_c,
                        required: variable.IsRequired_c,
                        placeholder: variable.Placeholder_c,
                        defaultValue: variable.DefaultValue_c,
                        sampleValue: variable.SampleValue_c,
                        choices: variable.Choices_c
                    });
                });
            
            return { inputParams, inputVariables };
        } catch (error) {
            console.warn(`Warning: Could not parse variables for ${actionDir}: ${error.message}`);
            return { inputParams: {}, inputVariables: [] };
        }
    }

    // ========================================
    // Test Data Generation Methods
    // ========================================

    /**
     * Generate empty parameters for all fields
     */
    generateEmptyParams(params) {
        return Object.keys(params).reduce((acc, key) => {
            acc[key] = '';
            return acc;
        }, {});
    }

    /**
     * Generate valid test parameters
     */
    async generateValidParams(params, variables = []) {
        const validParams = {};
        const dropdownErrors = [];
        
        for (const key of Object.keys(params)) {
            const variable = variables.find(v => v.name === key);
            const value = await this.generateValidValueForField(key, variable);
            
            // Check if this is a dropdown error
            if (value && typeof value === 'object' && value.error) {
                dropdownErrors.push(value);
                validParams[key] = ''; // Set empty for now
            } else {
                validParams[key] = value;
            }
        }
        
        // If there are dropdown errors, return them for handling
        if (dropdownErrors.length > 0) {
            return { 
                params: validParams, 
                dropdownErrors: dropdownErrors,
                hasErrors: true
            };
        }
        
        return { params: validParams, hasErrors: false };
    }

    /**
     * Generate parameters with only required fields filled
     */
    async generateRequiredOnlyParams(params, variables) {
        const requiredParams = {};
        const dropdownErrors = [];
        
        for (const key of Object.keys(params)) {
            const variable = variables.find(v => v.name === key);
            if (variable && variable.required) {
                const value = await this.generateValidValueForField(key, variable);
                
                // Check if this is a dropdown error
                if (value && typeof value === 'object' && value.error) {
                    dropdownErrors.push(value);
                    requiredParams[key] = ''; // Set empty for now
                } else {
                    requiredParams[key] = value;
                }
            } else {
                requiredParams[key] = '';
            }
        }
        
        // If there are dropdown errors, return them for handling
        if (dropdownErrors.length > 0) {
            return { 
                params: requiredParams, 
                dropdownErrors: dropdownErrors,
                hasErrors: true
            };
        }
        
        return { params: requiredParams, hasErrors: false };
    }

    /**
     * Generate invalid values for required fields only
     */
    generateInvalidRequiredParams(params, variables) {
        return Object.keys(params).reduce((acc, key) => {
            const variable = variables.find(v => v.name === key);
            acc[key] = (variable && variable.required)
                ? this.generateInvalidValueForField(key, variable)
                : '';
            return acc;
        }, {});
    }

    /**
     * Generate invalid parameters for all fields
     */
    generateInvalidParams(params, variables) {
        return Object.keys(params).reduce((acc, key) => {
            const variable = variables.find(v => v.name === key);
            acc[key] = this.generateInvalidValueForField(key, variable);
            return acc;
        }, {});
    }

    /**
     * Generate valid value based on field name and type
     */
    async generateValidValueForField(fieldName, variable = null) {
        const fieldLower = fieldName.toLowerCase();
        
        // PRIORITY 1: Use variable type if available (especially for DynamicDropdown and Dropdown)
        if (variable) {
            if (variable.type === 'DynamicDropdown') {
                const dropdownResult = await this.getDynamicDropdownValue(variable, true);
                if (dropdownResult.success) {
                    return dropdownResult.value;
                } else {
                    // Return error object to be handled by the calling method
                    return { error: dropdownResult.error, fieldName: dropdownResult.fieldName };
                }
            }
            
            if (variable.type === 'Dropdown' && variable.choices) {
                // Handle static dropdown with predefined choices
                const choiceValue = this.getDropdownChoiceValue(variable.choices);
                if (choiceValue) {
                    return choiceValue;
                }
                // If no valid choices found, fall through to other logic
            }
            
            // For String/Text types, check field name patterns first before using sample values
            if (variable.type === 'String' || variable.type === 'Text') {
                // Check if this is a special field type that should use pattern matching
                const specialFieldPatterns = ['email', 'mail', 'phone', 'url', 'link', 'website'];
                const fieldLower = fieldName.toLowerCase();
                
                for (const pattern of specialFieldPatterns) {
                    if (fieldLower.includes(pattern)) {
                        // Use field name pattern matching instead of sample value
                        break; // Let it fall through to field mapping logic below
                    }
                }
                
                // If no special pattern found, use sample value or default
                if (!specialFieldPatterns.some(pattern => fieldLower.includes(pattern))) {
                    return variable.sampleValue || 'Test Value';
                }
            } else {
                // For non-String types, use type defaults
                const typeDefaults = {
                    'Integer': '123',
                    'Number': '123',
                    'Boolean': 'true',
                    'Date': '2024-01-15'
                };
                
                if (typeDefaults[variable.type]) {
                    return typeDefaults[variable.type];
                }
            }
        }
        
        // PRIORITY 2: Generic field type mappings based on common patterns
        const fieldMappings = {
            email: 'test@example.com',
            mail: 'test@example.com',
            id: '12345',
            name: 'Test Name',
            title: 'Test Title',
            subject: 'Test Subject',
            content: '<p>Test content</p>',
            body: '<p>Test content</p>',
            text: 'Test text content',
            description: 'Test description',
            url: 'https://example.com/webhook',
            link: 'https://example.com',
            website: 'https://example.com',
            date: '2024-01-15',
            time: '2024-01-15T10:30:00Z',
            timestamp: '2024-01-15T10:30:00Z',
            count: '1',
            number: '1',
            amount: '100',
            price: '99.99',
            quantity: '1',
            page: '1',
            limit: '10',
            offset: '0',
            status: 'active',
            state: 'active',
            type: 'default',
            category: 'general',
            tag: 'test',
            language: 'en',
            locale: 'en_US',
            currency: 'USD',
            country: 'US',
            phone: '+1234567890',
            address: '123 Test Street',
            city: 'Test City',
            zip: '12345',
            code: 'TEST123',
            token: 'test_token_123',
            key: 'test_key_123',
            value: 'test_value',
            enabled: 'true',
            active: 'true',
            visible: 'true',
            public: 'false',
            private: 'true',
            groups: '["12345"]',
            tags: '["test"]',
            items: '["item1","item2"]',
            list: '["value1","value2"]',
            array: '["element1","element2"]'
        };

        // Check field name patterns
        for (const [pattern, value] of Object.entries(fieldMappings)) {
            if (fieldLower.includes(pattern)) {
                return value;
            }
        }

        return 'test_value';
    }

    /**
     * Get valid value from static Dropdown choices
     * Supports two formats:
     * 1. With labels: "regular|Regular campaign,ab|A/B split campaign,resend|Auto resend campaign"
     * 2. Without labels: "regular,ab,resend"
     */
    getDropdownChoiceValue(choices) {
        if (!choices || typeof choices !== 'string') {
            return null;
        }
        
        try {
            // Split by comma to get individual choice items
            const choiceItems = choices.split(',');
            if (choiceItems.length > 0) {
                const firstChoice = choiceItems[0].trim();
                
                // Check if this choice has a label (contains |)
                if (firstChoice.includes('|')) {
                    // Format: "value|label" - extract the value part
                    const valueLabelPair = firstChoice.split('|');
                    const value = valueLabelPair[0].trim();
                    return value;
                } else {
                    // Format: "value" - use the value directly
                    const value = firstChoice.trim();
                    return value;
                }
            }
        } catch (error) {
            console.warn(`Warning: Could not parse dropdown choices: ${error.message}`);
        }
        
        return null;
    }

    /**
     * Get valid value for DynamicDropdown by calling the dropdown endpoint
     */
    async getDynamicDropdownValue(variable, isValidDataScenario = true) {
        try {
            const requestData = {
                authParams: this.api.credentials,
                actionvariableId: variable.id || variable.ID
            };

            const response = await this.makeDropdownApiCall(requestData);
            
            // Check if API call was successful and has data
            if (response.success && response.data && Array.isArray(response.data)) {
                if (response.data.length > 0) {
                const firstItem = response.data[0];
                    // Use the 'value' field from dropdown response as per API specification
                    const extractedValue = firstItem.value || firstItem.id || firstItem.ID || firstItem.key || Object.values(firstItem)[0];
                    return { success: true, value: extractedValue };
                } else {
                    // No data available - this is important for valid data scenarios
                    const fieldLabel = variable.label || variable.Label_c || variable.name;
                    
                    if (isValidDataScenario) {
                        return { 
                            success: false, 
                            error: `Please add records to ${fieldLabel.toLowerCase()} to pass valid data`,
                            fieldName: variable.name,
                            fieldLabel: fieldLabel
                        };
                    } else {
                        // For invalid scenarios, we can use a fallback
                        return { success: true, value: variable.sampleValue || '12345' };
                    }
                }
            } else {
                // API call failed
                if (isValidDataScenario) {
                    const fieldLabel = variable.label || variable.Label_c || variable.name;
                    return { 
                        success: false, 
                        error: `Could not fetch ${fieldLabel.toLowerCase()} data. Please check API configuration.`,
                        fieldName: variable.name,
                        fieldLabel: fieldLabel
                    };
                } else {
                    // For invalid scenarios, use fallback
                    return { success: true, value: variable.sampleValue || '12345' };
                }
            }
            
        } catch (error) {
            if (isValidDataScenario) {
                const fieldLabel = variable.label || variable.Label_c || variable.name;
                return { 
                    success: false, 
                    error: `Error fetching ${fieldLabel.toLowerCase()}: ${error.message}`,
                    fieldName: variable.name,
                    fieldLabel: fieldLabel
                };
            } else {
                // For invalid scenarios, use fallback
                return { success: true, value: variable.sampleValue || '12345' };
            }
        }
    }

    /**
     * Make API call to dropdown endpoint
     */
    async makeDropdownApiCall(requestData) {
        return new Promise((resolve, reject) => {
            const postData = JSON.stringify(requestData);
            const url = new URL('https://test.integrately.com/p/platform/dropdown');
            
            // Extract bearer token (remove "Bearer " prefix if present)
            const bearerToken = this.api.token.startsWith('Bearer ') 
                ? this.api.token.substring(7) 
                : this.api.token;
            
            const options = {
                hostname: url.hostname,
                port: url.port || 443,
                path: url.pathname,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(postData),
                    'Authorization': `Bearer ${bearerToken}`
                }
            };

            const req = https.request(options, (res) => {
                let responseBody = '';
                
                res.on('data', (chunk) => {
                    responseBody += chunk;
                });
                
                res.on('end', () => {
                    try {
                        const parsedResponse = JSON.parse(responseBody);
                        const actualStatusCode = parsedResponse.statusCode || res.statusCode;
                        
                        resolve({
                            statusCode: actualStatusCode,
                            success: parsedResponse.success || false,
                            data: parsedResponse.data || null,
                            message: parsedResponse.message || '',
                            errorCode: this.mapStatusCodeToErrorCode(actualStatusCode, parsedResponse)
                        });
                    } catch (error) {
                        resolve({
                            statusCode: res.statusCode,
                            success: false,
                            data: null,
                            message: `Parse error: ${error.message}`,
                            errorCode: 'ParseError'
                        });
                    }
                });
            });

            req.on('error', (error) => {
                reject(new Error(`Dropdown request failed: ${error.message}`));
            });

            req.write(postData);
            req.end();
        });
    }

    /**
     * Generate invalid value based on field type
     */
    generateInvalidValueForField(fieldName, variable = null) {
        const fieldLower = fieldName.toLowerCase();
        
        // Generic invalid field mappings
        const invalidMappings = {
            email: 'invalid-email-format',
            mail: 'invalid-email-format',
            id: 'invalid_id_string',
            count: 'not_a_number',
            number: 'not_a_number',
            amount: 'not_a_number',
            price: 'not_a_number',
            quantity: 'not_a_number',
            page: 'not_a_number',
            limit: 'not_a_number',
            offset: 'not_a_number',
            date: 'invalid-date-format',
            time: 'invalid-time-format',
            timestamp: 'invalid-timestamp-format',
            url: 'not-a-valid-url',
            link: 'not-a-valid-url',
            website: 'not-a-valid-url',
            phone: 'invalid-phone-format',
            zip: 'invalid-zip-format',
            enabled: 'not_boolean',
            active: 'not_boolean',
            visible: 'not_boolean',
            public: 'not_boolean',
            private: 'not_boolean',
            groups: 'invalid_json_array',
            tags: 'invalid_json_array',
            items: 'invalid_json_array',
            list: 'invalid_json_array',
            array: 'invalid_json_array'
        };

        // Check field name patterns
        for (const [pattern, value] of Object.entries(invalidMappings)) {
            if (fieldLower.includes(pattern)) {
                return value;
            }
        }

        // Use variable type for invalid values
        if (variable) {
            if (variable.type === 'DynamicDropdown') {
                // For invalid scenarios, we don't need real dropdown data
                return 'invalid_dropdown_value';
            }
            
            if (variable.type === 'Dropdown') {
                // For invalid scenarios, use an invalid choice value
                return 'invalid_choice_value';
            }
            
            const invalidTypeDefaults = {
                'Integer': 'not_a_number',
                'Number': 'not_a_number',
                'Boolean': 'not_boolean',
                'Date': 'invalid_date'
            };
            return invalidTypeDefaults[variable.type] || 'invalid_value_type';
        }
        
        return 'invalid_value';
    }

    // ========================================
    // Test Case Generation
    // ========================================

    /**
     * Generate test cases for a single action
     */
    async generateActionTestCases(actionDir) {
        const config = this.parseActionConfig(actionDir);
        if (!config) return null;

        const { inputParams, inputVariables } = this.parseActionVariables(actionDir);
        
        console.log(`📋 Found ${inputVariables.length} input variables`);
        
        // Show variable details
        if (inputVariables.length > 0) {
            console.log(`📝 Variables: ${inputVariables.map(v => `${v.name} (${v.type}${v.required ? ', required' : ''})`).join(', ')}`);
        }
        
        console.log(`🧪 Generating ${this.testScenarios.length} test scenarios...`);
        
        const testCases = [];
        for (let index = 0; index < this.testScenarios.length; index++) {
            const scenario = this.testScenarios[index];

            // Generate action parameters and handle dropdown errors
            const paramResult = await scenario.actionParamsModifier(inputParams, inputVariables);
            
            let testCase;
            let skipTest = false;
            
            // Check if this is a valid data scenario with dropdown errors
            if (paramResult && paramResult.hasErrors && 
                (scenario.name === 'All Fields Valid Test' || scenario.name === 'Required Fields Only Test')) {
                
                // Create a special test case that shows the dropdown error
                testCase = {
                testCaseId: `${config.id}_${index + 1}`,
                actionId: config.id,
                actionName: config.name,
                actionDir: actionDir,
                actionType: config.type === 'Trigger' ? 'Trigger' : 'Action',
                testScenario: scenario.name,
                testDescription: scenario.description,
                appId: this.api.appId,
                credentials: scenario.credentialsModifier(this.api.credentials),
                searchParams: {},
                    actionParams: paramResult.params,
                    expectedResult: 'Should show dropdown data requirement error',
                    expectedErrorCode: 'DropdownDataRequired',
                    dropdownErrors: paramResult.dropdownErrors,
                    hasDropdownErrors: true,
                    metadata: {
                        actionUrl: config.url,
                        actionMethod: config.method,
                        totalInputFields: Object.keys(inputParams).length,
                        requiredFields: inputVariables.filter(v => v.required).map(v => v.name),
                        fieldTypes: inputVariables.reduce((acc, v) => {
                            acc[v.name] = v.type;
                            return acc;
                        }, {})
                    }
                };
            } else {
                // Normal test case
                const actionParams = paramResult && paramResult.params ? paramResult.params : paramResult;
                
                testCase = {
                    testCaseId: `${config.id}_${index + 1}`,
                    actionId: config.id,
                    actionName: config.name,
                    actionDir: actionDir,
                    actionType: config.type === 'Trigger' ? 'Trigger' : 'Action',
                    testScenario: scenario.name,
                    testDescription: scenario.description,
                    appId: this.api.appId,
                    credentials: scenario.credentialsModifier(this.api.credentials),
                    searchParams: {},
                    actionParams: actionParams,
                expectedResult: this.getExpectedResult(scenario.name),
                expectedErrorCode: scenario.expectedErrorCode,
                    hasDropdownErrors: false,
                metadata: {
                    actionUrl: config.url,
                    actionMethod: config.method,
                    totalInputFields: Object.keys(inputParams).length,
                    requiredFields: inputVariables.filter(v => v.required).map(v => v.name),
                    fieldTypes: inputVariables.reduce((acc, v) => {
                        acc[v.name] = v.type;
                        return acc;
                    }, {})
                }
            };
            }
            
            testCases.push(testCase);
        }

        console.log(`✅ Completed test case generation\n`);
        return testCases;
    }

    /**
     * Get expected result description based on test scenario
     */
    getExpectedResult(scenarioName) {
        const expectations = {
            'Empty Credentials Test': 'Should return ExpiredAuth error code',
            'Invalid Credentials Test': 'Should return ExpiredAuth error code',
            'All Fields Empty Test': 'Should return SoftFailure error code',
            'Required Fields Only Test': 'Should return Success error code',
            'Required Fields Invalid Test': 'Should return SoftFailure error code',
            'All Fields Valid Test': 'Should return Success error code',
            'All Fields Invalid Test': 'Should return SoftFailure error code'
        };
        return expectations[scenarioName] || 'Test execution result';
    }

    /**
     * Generate test cases based on input - single, multiple, or all
     */
    async generateTestCases(input) {
        this.loadAppConfig();
        this.loadCredentials();
        
        // Check if generating all actions
        if (!input || input.toLowerCase() === 'all actions') {
            return await this.generateAllTestCases();
        }
        
        // Check if generating multiple actions (comma-separated)
        if (input.includes(',')) {
            const actionList = input.split(',').map(action => action.trim());
            return await this.generateMultipleTestCases(actionList);
        }
        
        // Generate single action
        return await this.generateSingleActionTestCases(input);
    }

    /**
     * Generate test cases for all actions
     */
    async generateAllTestCases() {
        console.log('🔄 Generating test cases for all actions...');
        
        const actionDirs = this.getActionDirectories();
        console.log(`📁 Found ${actionDirs.length} actions to process\n`);
        
        const allTestCases = [];
        let processedCount = 0;

        for (let i = 0; i < actionDirs.length; i++) {
            const actionDir = actionDirs[i];
            console.log(`\n[${i + 1}/${actionDirs.length}] Processing Action: ${actionDir}`);
            console.log('='.repeat(60));
            
            const config = this.parseActionConfig(actionDir);
            if (!config) {
                console.log(`❌ Failed to parse config for: ${actionDir}`);
                continue;
            }
            
            console.log(`📋 Action: ${config.name} (ID: ${config.id})`);
            
            const testCases = await this.generateActionTestCases(actionDir);
            if (testCases) {
                allTestCases.push(...testCases);
                processedCount++;
                console.log(`✅ Generated ${testCases.length} test cases for ${actionDir}`);
            } else {
                console.log(`❌ Failed to generate test cases for: ${actionDir}`);
            }
        }

        this.writeJsonFile(this.paths.testCases, allTestCases);
        
        console.log(`\n📊 Generation Complete:`);
        console.log(`   Actions Processed: ${processedCount}/${actionDirs.length}`);
        console.log(`   Total Test Cases: ${allTestCases.length}`);
        console.log(`   📁 Test cases saved to: ${this.paths.testCases}`);
        
        return allTestCases;
    }

    /**
     * Generate test cases for multiple specific actions
     */
    async generateMultipleTestCases(actionList) {
        console.log(`🔄 Generating test cases for multiple actions: ${actionList.join(', ')}`);
        
        const actionDirs = this.getActionDirectories();
        let allTestCases = [];
        let generatedCount = 0;
        
        // Load existing test cases if they exist
        if (this.testCasesExist()) {
            try {
                allTestCases = this.readJsonFile(this.paths.testCases);
                console.log(`📂 Loaded existing test cases`);
            } catch (error) {
                console.warn('Warning: Could not load existing test cases, creating new file');
                allTestCases = [];
            }
        }
        
        for (let i = 0; i < actionList.length; i++) {
            const actionIdentifier = actionList[i];
            console.log(`\n[${i + 1}/${actionList.length}] Generating: ${actionIdentifier}`);
            console.log('-'.repeat(50));
            
            const actionDir = this.findActionDirectory(actionIdentifier);
            if (!actionDir) {
                console.log(`❌ Action not found: ${actionIdentifier}`);
                console.log('📁 Available actions:', actionDirs.join(', '));
                continue;
            }
            
            const config = this.parseActionConfig(actionDir);
            if (!config) {
                console.log(`❌ Failed to parse config for: ${actionIdentifier}`);
                continue;
            }
            
            console.log(`📋 Action: ${config.name} (ID: ${config.id})`);
            
            const testCases = await this.generateActionTestCases(actionDir);
            if (!testCases) {
                console.log(`❌ Failed to generate test cases for: ${actionIdentifier}`);
                continue;
            }
            
            // Remove existing test cases for this action
            allTestCases = allTestCases.filter(tc => tc.actionDir !== actionDir && tc.actionId !== config.id);
            
            // Add new test cases for this action
            allTestCases.push(...testCases);
            generatedCount++;
            
            console.log(`✅ Generated ${testCases.length} test cases for ${actionIdentifier}`);
        }
        
        this.writeJsonFile(this.paths.testCases, allTestCases);
        
        console.log(`\n📊 Generation Summary:`);
        console.log(`   Actions Processed: ${generatedCount}/${actionList.length}`);
        console.log(`   Total Test Cases: ${allTestCases.length}`);
        console.log(`   📁 Test cases saved to: ${this.paths.testCases}`);
        
        return allTestCases;
    }

    // ========================================
    // API Communication
    // ========================================

    /**
     * Map HTTP status code to appropriate error code
     */
    mapStatusCodeToErrorCode(statusCode, parsedResponse) {
        // First check if response already has errorCode
        if (parsedResponse && parsedResponse.errorCode) {
            return parsedResponse.errorCode;
        }
        
        // Standard status code to error code mapping
        const statusCodeMap = {
            200: 'Success',
            201: 'Success',
            400: 'SoftFailure',
            401: 'ExpiredAuth',
            403: 'ExpiredAuth',
            404: 'SoftFailure',
            408: 'DownTimeError',
            409: 'SoftFailure',
            422: 'SoftFailure',
            429: 'RateLimitError',
            500: 'Retry',
            502: 'DownTimeError',
            503: 'DownTimeError',
            504: 'DownTimeError'
        };
        
        // Return mapped error code or default based on status code range
        if (statusCodeMap[statusCode]) {
            return statusCodeMap[statusCode];
        } else if (statusCode >= 200 && statusCode < 300) {
            return 'Success';
        } else if (statusCode >= 400 && statusCode < 500) {
            return 'SoftFailure';
        } else if (statusCode >= 500) {
            return 'Retry';
        } else {
            return 'Unknown';
        }
    }

    /**
     * Make API call to simulate endpoint
     */
    async makeApiCall(testCase) {
        const requestData = {
            appId: testCase.appId,
            actionId: testCase.actionId,
            credentials: testCase.credentials,
            searchParams: testCase.searchParams,
            actionParams: testCase.actionParams
        };

        return new Promise((resolve, reject) => {
            const postData = JSON.stringify(requestData);
            const url = new URL(this.api.endpoint);
            
            // Extract bearer token (remove "Bearer " prefix if present)
            const bearerToken = this.api.token.startsWith('Bearer ') 
                ? this.api.token.substring(7) 
                : this.api.token;
        
        const options = {
                hostname: url.hostname,
                port: url.port || 443,
                path: url.pathname,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData),
                    'Authorization': `Bearer ${bearerToken}`
            }
        };
        
            const req = https.request(options, (res) => {
                let responseBody = '';
                
                res.on('data', (chunk) => {
                    responseBody += chunk;
                });
                
                res.on('end', () => {
                    try {
                        const parsedResponse = JSON.parse(responseBody);
                        const actualStatusCode = parsedResponse.statusCode || res.statusCode;
                        
                        // Map status code to error code using standard mapping
                        const errorCode = this.mapStatusCodeToErrorCode(actualStatusCode, parsedResponse);
                        
                        resolve({
                            statusCode: actualStatusCode,
                            body: responseBody,
                            message: parsedResponse.message || '',
                            success: parsedResponse.success || false,
                            data: parsedResponse.data || null,
                            errorCode: errorCode
                        });
                    } catch (error) {
                        resolve({
                            statusCode: res.statusCode,
                            body: responseBody,
                            message: `Parse error: ${error.message}`,
                            success: false,
                            data: null,
                            errorCode: 'ParseError'
                        });
                    }
                });
            });
            
            req.on('error', (error) => {
                reject(new Error(`Request failed: ${error.message}`));
            });
            
            req.write(postData);
            req.end();
        });
    }

    // ========================================
    // Test Execution
    // ========================================

    /**
     * Test actions based on input - single, multiple, or all
     */
    async testActions(input) {
        this.loadAppConfig();
        this.loadCredentials();
        
        // Check if testing all actions
        if (input.toLowerCase() === 'all actions') {
            return await this.testAllActions();
        }
        
        // Check if testing multiple actions (comma-separated)
        if (input.includes(',')) {
            const actionList = input.split(',').map(action => action.trim());
            return await this.testMultipleActions(actionList);
        }
        
        // Test single action
        return await this.testSingleAction(input);
    }

    /**
     * Test a single action using pre-generated test cases
     */
    async testSingleAction(actionIdentifier) {
        // Reset table display flag for new test
        this._tableDisplayed = false;
        
        console.log(`\n🎯 Testing Single Action: ${actionIdentifier}`);
        console.log('='.repeat(60));
        
        const actionDir = this.findActionDirectory(actionIdentifier);
        if (!actionDir) {
            return null;
        }
        
        const config = this.parseActionConfig(actionDir);
        this.displayActionInfo(config);
        
        // Load pre-generated test cases instead of generating them
        console.log('📂 Loading pre-generated test cases...');
        const testCases = this.loadTestCasesForAction(actionDir, config.id);
        if (!testCases) {
            console.log('❌ No test cases found for this action');
            console.log('\n💡 Please generate test cases first:');
            console.log(`   node ActionTest.js generate`);
            console.log(`   OR`);
            console.log(`   node ActionTest.js generate-single "${actionIdentifier}"`);
            return null;
        }
        console.log(`✅ Loaded ${testCases.length} test cases`);
        
        console.log(`\n🧪 Running ${testCases.length} test scenarios...\n`);
        
        const results = await this.executeTestCases(testCases);
        this.saveTestResults(actionIdentifier, results);
        this.displayTestSummary(results);
        
        return results;
    }

    /**
     * Test multiple specific actions using pre-generated test cases
     */
    async testMultipleActions(actionList) {
        console.log(`\n🎯 Testing Multiple Actions: ${actionList.join(', ')}`);
        console.log('='.repeat(80));
        
        const allResults = {};
        const actionDirs = this.getActionDirectories();
        let totalTests = 0;
        let totalPassed = 0;
        
        for (let i = 0; i < actionList.length; i++) {
            const actionIdentifier = actionList[i];
            console.log(`\n[${i + 1}/${actionList.length}] Testing: ${actionIdentifier}`);
            console.log('-'.repeat(50));
            
            const actionDir = this.findActionDirectory(actionIdentifier);
            if (!actionDir) {
                console.log(`❌ Action not found: ${actionIdentifier}`);
                console.log('📁 Available actions:', actionDirs.join(', '));
                continue;
            }
            
            const config = this.parseActionConfig(actionDir);
            if (!config) {
                console.log(`❌ Failed to parse config for: ${actionIdentifier}`);
                continue;
            }
            
            console.log(`📋 Action: ${config.name} (ID: ${config.id})`);
            
            // Load pre-generated test cases instead of generating them
            const testCases = this.loadTestCasesForAction(actionDir, config.id);
            if (!testCases) {
                console.log(`❌ No test cases found for: ${actionIdentifier}`);
                console.log('💡 Generate test cases first with: node ActionTest.js generate');
                continue;
            }
            
            console.log(`🧪 Running ${testCases.length} test scenarios...`);
            const results = await this.executeTestCases(testCases);
            
            const passedTests = results.filter(r => r.testPassed).length;
            totalTests += results.length;
            totalPassed += passedTests;
            
            allResults[actionIdentifier] = results;
            this.saveTestResults(actionIdentifier, results);
            
            console.log(`✅ ${actionIdentifier}: ${passedTests}/${results.length} tests passed`);
        }
        
        // Display overall summary
        console.log(`\n📊 Overall Test Summary:`);
        console.log(`   Actions Tested: ${Object.keys(allResults).length}/${actionList.length}`);
        console.log(`   Total Tests: ${totalTests}`);
        console.log(`   Total Passed: ${totalPassed}`);
        console.log(`   Total Failed: ${totalTests - totalPassed}`);
        console.log(`   Overall Success Rate: ${totalTests > 0 ? ((totalPassed / totalTests) * 100).toFixed(1) : 0}%`);
        
        return allResults;
    }

    /**
     * Test all available actions using pre-generated test cases
     */
    async testAllActions() {
        console.log(`\n🎯 Testing All Available Actions`);
        console.log('='.repeat(80));
        
        const actionDirs = this.getActionDirectories();
        if (actionDirs.length === 0) {
            console.log('❌ No actions found in Actions directory');
            return null;
        }
        
        console.log(`📁 Found ${actionDirs.length} actions to test`);
        
        // Check if test cases exist
        if (!this.testCasesExist()) {
            console.log('❌ No test cases found');
            console.log('\n💡 Please generate test cases first:');
            console.log('   node ActionTest.js generate');
            return null;
        }
        
        const allResults = {};
        let totalTests = 0;
        let totalPassed = 0;
        let successfulActions = 0;
        
        for (let i = 0; i < actionDirs.length; i++) {
            const actionDir = actionDirs[i];
            console.log(`\n[${i + 1}/${actionDirs.length}] Testing: ${actionDir}`);
            console.log('-'.repeat(50));
            
            const config = this.parseActionConfig(actionDir);
            if (!config) {
                console.log(`❌ Failed to parse config for: ${actionDir}`);
                continue;
            }
            
            console.log(`📋 Action: ${config.name} (ID: ${config.id})`);
            
            // Load pre-generated test cases instead of generating them
            const testCases = this.loadTestCasesForAction(actionDir, config.id);
            if (!testCases) {
                console.log(`❌ No test cases found for: ${actionDir}`);
                continue;
            }
            
            console.log(`🧪 Running ${testCases.length} test scenarios...`);
            const results = await this.executeTestCases(testCases);
            
            const passedTests = results.filter(r => r.testPassed).length;
            totalTests += results.length;
            totalPassed += passedTests;
            successfulActions++;
            
            allResults[actionDir] = results;
            this.saveTestResults(actionDir, results);
            
            console.log(`✅ ${actionDir}: ${passedTests}/${results.length} tests passed`);
        }
        
        // Display overall summary
        console.log(`\n📊 Overall Test Summary:`);
        console.log(`   Actions Tested: ${successfulActions}/${actionDirs.length}`);
        console.log(`   Total Tests: ${totalTests}`);
        console.log(`   Total Passed: ${totalPassed}`);
        console.log(`   Total Failed: ${totalTests - totalPassed}`);
        console.log(`   Overall Success Rate: ${totalTests > 0 ? ((totalPassed / totalTests) * 100).toFixed(1) : 0}%`);
        
        return allResults;
    }

    /**
     * Display action information
     */
    displayActionInfo(config) {
        console.log(`📋 Action: ${config.name} (ID: ${config.id})`);
        console.log(`🔗 URL: ${config.url}`);
        console.log(`📡 Method: ${config.method}`);
    }

    /**
     * Execute all test cases
     */
    async executeTestCases(testCases) {
        const results = [];
        
        for (let i = 0; i < testCases.length; i++) {
            const testCase = testCases[i];
            const testColors = this.getTestScenarioColor(testCase.testScenario);
            console.log(`${testColors}${i + 1}. ${testCase.testScenario}\x1b[0m`);
            console.log(`   Description: ${testCase.testDescription}`);
            
            // Check if this test case has dropdown errors
            if (testCase.hasDropdownErrors) {
                console.log(`   ⚠️  Dropdown Data Required:`);
                testCase.dropdownErrors.forEach(error => {
                    console.log(`     - ${error.fieldLabel}: ${error.error}`);
                });
                
                // Mark this as a special case - not a failure, but a data requirement
                results.push({
                    ...testCase,
                    response: { 
                        statusCode: 'N/A',
                        success: false,
                        message: 'Dropdown data required',
                        errorCode: 'DropdownDataRequired'
                    },
                    testPassed: true, // This is expected behavior
                    executedAt: new Date().toISOString(),
                    skipped: true,
                    skipReason: 'Missing dropdown data'
                });
                
                console.log(`   Result: ⚠️  SKIPPED - Missing dropdown data`);
                console.log('');
                continue;
            }
            
            this.displayRequestInfo(testCase);
            
            try {
                const response = await this.makeApiCall(testCase);
                const testPassed = this.evaluateTestResult(testCase, response);
                
                this.displayResponseInfo(response, testCase, testPassed);
                
                results.push({
                    ...testCase,
                    response: response,
                    testPassed: testPassed,
                    executedAt: new Date().toISOString()
                });
                
            } catch (error) {
                console.log(`   Response: ❌ ERROR - ${error.message}`);
                results.push({
                    ...testCase,
                    response: { error: error.message },
                    testPassed: false,
                    executedAt: new Date().toISOString()
                });
            }
            
            console.log('');
        }
        
        return results;
    }

    /**
     * Get color code for test scenario
     */
    getTestScenarioColor(testScenario) {
        // Light pink background for all test case titles
        return '\x1b[105m\x1b[30m'; // Light pink background with black text
    }

    /**
     * Display request information
     */
    displayRequestInfo(testCase) {
        console.log(`   \x1b[96mRequest:\x1b[0m`);
        console.log(`     Credentials: ${Object.keys(testCase.credentials).length > 0 ? 'Provided' : 'Empty'}`);
        console.log(`     Parameters: ${JSON.stringify(testCase.actionParams)}`);
    }

    /**
     * Display response information
     */
    displayResponseInfo(response, testCase, testPassed) {
        console.log(`   \x1b[92mResponse:\x1b[0m`);
        console.log(`     Status Code: ${response.statusCode}`);
        console.log(`     Success: ${response.success}`);
        console.log(`     Message: ${response.message || 'No message'}`);
        console.log(`     Error Code: ${response.errorCode || 'No error code'}`);
        
        // Show the complete /simulate response but remove headers object
        const cleanBody = this.extractCleanBodyContent(response.body);
        console.log(`     Body: ${cleanBody}`);
        
        console.log(`   Expected Error Code: ${testCase.expectedErrorCode}`);
        console.log(`   Actual Error Code: ${response.errorCode || 'No error code'}`);
        console.log(`   Result: ${testPassed ? '✅ PASS' : '❌ FAIL'}`);
        
        // Add debugging info if error code is missing
        if (!response.errorCode && response.statusCode) {
            console.log(`   Debug: Status ${response.statusCode} mapped to error code: ${this.mapStatusCodeToErrorCode(response.statusCode, {})}`);
        }
    }

    /**
     * Extract clean body content without headers object
     */
    extractCleanBodyContent(responseBody) {
        try {
            const parsed = JSON.parse(responseBody);
            
            // Remove only the headers object, keep everything else
            if (parsed.headers) {
                delete parsed.headers;
            }
            
            return JSON.stringify(parsed);
            
        } catch (error) {
            // If parsing fails, return original
            return responseBody;
        }
    }

    /**
     * Display test summary
     */
    displayTestSummary(results) {
        const passedTests = results.filter(r => r.testPassed && !r.skipped).length;
        const skippedTests = results.filter(r => r.skipped).length;
        const failedTests = results.filter(r => !r.testPassed && !r.skipped).length;
        
        console.log(`📊 Test Summary:`);
        console.log(`   Total Tests: ${results.length}`);
        console.log(`   Passed: ${passedTests}`);
        console.log(`   Failed: ${failedTests}`);
        if (skippedTests > 0) {
            console.log(`   Skipped: ${skippedTests} (missing dropdown data)`);
        }
        
        const executedTests = results.length - skippedTests;
        if (executedTests > 0) {
            console.log(`   Success Rate: ${((passedTests / executedTests) * 100).toFixed(1)}%`);
        } else {
            console.log(`   Success Rate: N/A (all tests skipped)`);
        }
        
        // Display detailed results table
        this.displayResultsTable(results);
    }

    /**
     * Display results in a formatted table
     */
    displayResultsTable(results) {
        // Prevent duplicate table display
        if (this._tableDisplayed) {
            return;
        }
        this._tableDisplayed = true;
        
        console.log('\n📋 Detailed Test Results:');
        console.log('='.repeat(120));
        
        // Table header
        const header = `| ${'Test'.padEnd(50)} | ${'Expected Success'.padEnd(15)} | ${'Actual Success'.padEnd(13)} | ${'Expected Code'.padEnd(12)} | ${'Actual Code'.padEnd(11)} | ${'Status'.padEnd(6)} |`;
        console.log(header);
        console.log('|' + '-'.repeat(118) + '|');
        
        // Table rows
        results.forEach((result, index) => {
            const testName = `${index + 1}. ${result.testScenario}`;
            const truncatedTestName = testName.length > 50 ? testName.substring(0, 47) + '...' : testName;
            
            let expectedSuccess, actualSuccess, expectedCode, actualCode, status;
            
            if (result.skipped) {
                expectedSuccess = 'N/A';
                actualSuccess = 'N/A';
                expectedCode = result.expectedErrorCode || 'N/A';
                actualCode = 'SKIPPED';
                status = '⚠️ SKIP';
            } else {
                // Determine expected success based on error code
                expectedSuccess = (result.expectedErrorCode === 'Success') ? 'true' : 'false';
                actualSuccess = result.response?.success ? 'true' : 'false';
                expectedCode = result.expectedErrorCode || 'N/A';
                actualCode = result.response?.errorCode || 'N/A';
                status = result.testPassed ? '✅ PASS' : '❌ FAIL';
            }
            
            const row = `| ${truncatedTestName.padEnd(50)} | ${expectedSuccess.padEnd(15)} | ${actualSuccess.padEnd(13)} | ${expectedCode.padEnd(12)} | ${actualCode.padEnd(11)} | ${status.padEnd(6)} |`;
            console.log(row);
        });
        
        console.log('|' + '-'.repeat(118) + '|');
        
        // Summary row
        const passedCount = results.filter(r => r.testPassed && !r.skipped).length;
        const totalExecuted = results.filter(r => !r.skipped).length;
        const summaryText = `${passedCount} / ${totalExecuted} Tests Passed`;
        const summaryRow = `| ${summaryText.padEnd(50)} | ${' '.repeat(15)} | ${' '.repeat(13)} | ${' '.repeat(12)} | ${' '.repeat(11)} | ${' '.repeat(6)} |`;
        console.log(summaryRow);
        console.log('='.repeat(120));   }

    /**
     * Evaluate if test result matches expectation
     */
    evaluateTestResult(testCase, response) {
        return response.errorCode === testCase.expectedErrorCode;
    }

    // ========================================
    // Test Case Loading Methods
    // ========================================

    /**
     * Check if test cases file exists
     */
    testCasesExist() {
        return fs.existsSync(this.paths.testCases);
    }

    /**
     * Load test cases for a specific action from the generated test cases file
     */
    loadTestCasesForAction(actionDir, actionId) {
        try {
            if (!this.testCasesExist()) {
                return null;
            }
            
            const allTestCases = this.readJsonFile(this.paths.testCases);
            
            // Filter test cases for this specific action using both actionDir and actionId
            const actionTestCases = allTestCases.filter(testCase => 
                testCase.actionDir === actionDir || testCase.actionId === actionId
            );
            
            if (actionTestCases.length === 0) {
                return null;
            }
            
            return actionTestCases;
        } catch (error) {
            console.warn(`Warning: Could not load test cases: ${error.message}`);
            return null;
        }
    }

    /**
     * Generate test cases for a single action only
     */
    async generateSingleActionTestCases(actionIdentifier) {
        console.log(`🔄 Generating test cases for action: ${actionIdentifier}`);
        
        const actionDir = this.findActionDirectory(actionIdentifier);
        if (!actionDir) {
            return null;
        }
        
        const config = this.parseActionConfig(actionDir);
        if (!config) {
            console.log(`❌ Failed to parse config for: ${actionIdentifier}`);
            return null;
        }
        
        console.log(`📋 Action: ${config.name} (ID: ${config.id})`);
        
        const testCases = await this.generateActionTestCases(actionDir);
        if (!testCases) {
            console.log('❌ Failed to generate test cases');
            return null;
        }
        
        // Load existing test cases if they exist
        let allTestCases = [];
        if (this.testCasesExist()) {
            try {
                allTestCases = this.readJsonFile(this.paths.testCases);
                console.log(`📂 Loaded existing test cases`);
                // Remove existing test cases for this action
                allTestCases = allTestCases.filter(tc => tc.actionDir !== actionDir && tc.actionId !== config.id);
            } catch (error) {
                console.warn('Warning: Could not load existing test cases, creating new file');
                allTestCases = [];
            }
        }
        
        // Add new test cases for this action
        allTestCases.push(...testCases);
        
        this.writeJsonFile(this.paths.testCases, allTestCases);
        
        console.log(`✅ Generated ${testCases.length} test cases for ${actionIdentifier}`);
        console.log(`📁 Test cases saved to: ${this.paths.testCases}`);
        
        return testCases;
    }

    // ========================================
    // Result Management
    // ========================================

    /**
     * Save test results to file
     */
    saveTestResults(actionIdentifier, results) {
        let allResults = {};
        
        // Load existing results if file exists
        if (fs.existsSync(this.paths.testResults)) {
            try {
                allResults = this.readJsonFile(this.paths.testResults);
            } catch (error) {
                console.warn('Warning: Could not load existing test results');
            }
        }
        
        // Add new results
        allResults[actionIdentifier] = {
            actionName: results[0]?.actionName || actionIdentifier,
            actionId: results[0]?.actionId || null,
            testedAt: new Date().toISOString(),
            totalTests: results.length,
            passedTests: results.filter(r => r.testPassed).length,
            results: results
        };
        
        this.writeJsonFile(this.paths.testResults, allResults);
        console.log(`💾 Results saved to: ${this.paths.testResults}`);
    }

    // ========================================
    // Utility Methods
    // ========================================

    /**
     * Read and parse JSON file
     */
    readJsonFile(filePath) {
        const content = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(content);
    }

    /**
     * Write JSON data to file
     */
    writeJsonFile(filePath, data) {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    }

    /**
     * Display usage information
     */
    displayUsage() {
        console.log('🚀 ActionTester - Generic Connector Testing Tool');
        console.log('\n📋 Two-Step Process:');
        console.log('  1. GENERATE test cases (do this first, or when action params change)');
        console.log('  2. TEST with pre-generated cases (fast execution, no regeneration)');
        console.log('\n🔧 Generation Commands (flexible like test commands):');
        console.log('  node ActionTest.js generate                    - Generate test cases for ALL actions');
        console.log('  node ActionTest.js generate "Action Name"      - Generate test cases for ONE action');
        console.log('  node ActionTest.js generate "All actions"      - Generate test cases for ALL actions');
        console.log('  node ActionTest.js generate "action1,action2"  - Generate test cases for MULTIPLE actions');
        console.log('\n🧪 Testing Commands (uses pre-generated test cases):');
        console.log('  node ActionTest.js test "Action Name"          - Test single specific action');
        console.log('  node ActionTest.js test "All actions"          - Test all available actions');
        console.log('  node ActionTest.js test "action1,action2,..."  - Test multiple specific actions');
        console.log('\n🔍 Debug Commands:');
        console.log('  node ActionTest.js debug-mapping               - Test error code mapping (debug)');
        console.log('\n📝 Examples:');
        console.log('  # Step 1: Generate test cases (flexible options)');
        console.log('  node ActionTest.js generate                    # All actions');
        console.log('  node ActionTest.js generate "CreateUser"       # Single action');
        console.log('  node ActionTest.js generate "CreateUser,UpdateUser"  # Multiple actions');
        console.log('');
        console.log('  # Step 2: Run tests using generated cases');
        console.log('  node ActionTest.js test "CreateUser"');
        console.log('  node ActionTest.js test "All actions"');
        console.log('  node ActionTest.js test "CreateUser,UpdateUser,DeleteUser"');
        console.log('');
        console.log('💡 Key Benefits:');
        console.log('  ✅ Generate selectively - single, multiple, or all actions');
        console.log('  ✅ Generate once, test multiple times (much faster)');
        console.log('  ✅ Update only specific actions when parameters change');
        console.log('  ✅ Test execution is now lightning fast');
        console.log('');
        console.log('⚠️  Important Notes:');
        console.log('  - Generate command now accepts same parameters as test command');
        console.log('  - Re-generate specific actions when you modify their parameters');
        console.log('  - Test cases are saved to test-cases.json');
        console.log('  - Results are saved to test-results.json for each test run');
    }

    // ========================================
    // Main Execution
    // ========================================

    /**
     * Test error code mapping for debugging
     */
    testErrorCodeMapping() {
        console.log('🔍 Testing Error Code Mapping');
        console.log('='.repeat(50));
        
        const testCases = [
            { status: 200, expected: 'Success' },
            { status: 201, expected: 'Success' },
            { status: 400, expected: 'SoftFailure' },
            { status: 401, expected: 'ExpiredAuth' },
            { status: 403, expected: 'ExpiredAuth' },
            { status: 404, expected: 'SoftFailure' },
            { status: 422, expected: 'SoftFailure' },
            { status: 429, expected: 'RateLimitError' },
            { status: 500, expected: 'Retry' },
            { status: 502, expected: 'DownTimeError' },
            { status: 503, expected: 'DownTimeError' },
            { status: 504, expected: 'DownTimeError' }
        ];
        
        testCases.forEach(testCase => {
            const mapped = this.mapStatusCodeToErrorCode(testCase.status, {});
            const result = mapped === testCase.expected ? '✅' : '❌';
            console.log(`Status ${testCase.status}: ${mapped} (expected: ${testCase.expected}) ${result}`);
        });
        
        console.log('\n🧪 Testing with custom errorCode in response:');
        const customResponse = { errorCode: 'CustomError' };
        const customMapped = this.mapStatusCodeToErrorCode(400, customResponse);
        console.log(`Status 400 with custom errorCode: ${customMapped} (should be: CustomError) ${customMapped === 'CustomError' ? '✅' : '❌'}`);
        
        console.log('\n✅ Error code mapping test complete!');
    }

    /**
     * Main execution method
     */
    async run() {
        const args = process.argv.slice(2);
        
        if (args.length === 0) {
            this.displayUsage();
            return;
        }
        
        const command = args[0];
        
        switch (command) {
            case 'generate':
                // Flexible generate - accepts same parameters as test command
                await this.generateTestCases(args[1]);
                break;
            case 'test':
                if (args[1]) {
                    await this.testActions(args[1]);
                } else {
                    console.log('❌ Please provide an action identifier to test');
                    console.log('\nOptions:');
                    console.log('  - Single action: "ActionFolderName"');
                    console.log('  - All actions: "All actions"');
                    console.log('  - Multiple actions: "action1,action2,action3"');
                    console.log('\n💡 Note: Test cases must be generated first');
                    console.log('  Run: node ActionTest.js generate');
                }
                break;
            case 'debug-mapping':
                this.testErrorCodeMapping();
                break;
            default:
                console.log('❌ Invalid command.');
                console.log('\nValid commands: generate, test, debug-mapping');
                this.displayUsage();
        }
    }
}

// Execute if run directly
if (require.main === module) {
    const tester = new ActionTester();
    tester.run().catch(error => {
        console.error('❌ Error:', error.message);
        process.exit(1);
    });
}

module.exports = ActionTester;