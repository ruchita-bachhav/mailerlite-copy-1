var app = {
    errorStatusCodeMap: function () {
        __Logger.log("test124521");
        return {
            200: "softError",
            401: "expiredAuth",
            429: "rateLimitError",
            500: "retry",
            502: "downTimeError",
            503: "downTimeError",
            504: "downTimeError",
            400: "softError",
            403: "expiredAuth",
            404: "softError",
            422: "softError",
            408: "downTimeError",
            409: "softError"
        };
    },
    errorKeys: function () {
        return "msg";
    },
    checkErrorMessage: function(responseBodyAsJson, statusCode) {
       
        var message = "";
        var isError = false;
        var fn = "success";
        var responseBody = JSON.parse(responseBodyAsJson);
        if (responseBody.message || responseBody.statusCode || responseBody.message=="") {
            isError = true;
            fn = "softError";
        }
        fn = app.errorStatusCodeMap()[statusCode];
        var msg = [];
        if (responseBody.errors && typeof(responseBody.errors) == "object" && !(Array.isArray(responseBody.errors))) {
            Object.keys(responseBody.errors).forEach(function(errkeys) {
                if (Array.isArray(responseBody.errors[errkeys])) {
                    msg.push(responseBody.errors[errkeys].join());
                }
            });
            message=msg.join();
        } else if (responseBody.message) {
            if(responseBody.message.startsWith("<")){
                message = "Service is down. Please retry.";
                fn = "retry";
            }else{
                message = responseBody.message;
            }
        }
        return {
            isErrorFound: isError,
            message: message,
            fn: fn
        };
    },
    toIntegratelyFields: function(response) {
        var mappingJsonObject = {
            "text": "String",
            "number": "Integer",
            "date": "Date",

        };
        var body = JSON.parse(response.Body);
        var rawbody = JSON.parse(response.RawBody);
        if (response.Body.startsWith("{")) {
            if (body.data && Array.isArray(body.data) && rawbody.type == "input") {
                var arrayinput = [];
                body.data.forEach(function(dataobj) {
                    var obj = {};
                    obj.name = "fields."+dataobj.key;
                    obj.label = dataobj.name;
                    obj.isRequired = false;
                    obj.type = mappingJsonObject[dataobj.type];
                    arrayinput.push(obj);
                });
                return success(JSON.stringify(arrayinput));
            } else if (body.data && Array.isArray(body.data) && rawbody.type == "output") {
                var array = [];
                body.data.forEach(function(dataobj) {
                    var Outputobj = {};
                    Outputobj.name = "fields."+dataobj.key;
                    Outputobj.label = dataobj.name;
                    Outputobj.isRequired = false;
                    Outputobj.type = "String";
                    array.push(Outputobj);
                });
                return success(JSON.stringify(array));
            } else {
                return success("[]");
            }
        }
    },
    removeEmptyOrNull: function (obj) {
        var keys = Object.keys(obj);
        for (var k = 0; k < keys.length; k++) {
            var key = keys[k];
            if (obj[key] && typeof obj[key] === 'object') {
                this.removeEmptyOrNull(obj[key]);
            } else if (Array.isArray(obj[key])) {
                this.removeEmptyOrNull(obj[key][0]);
            } else if (!obj[key] || obj[key] == undefined || obj[key] == "") {
                delete obj[key];
            }
        }

        return obj;
    },
    subscribeToWebhook: function(request) {
        var requestBody;
        if (request.Body != "" && request.Body != null) {
            requestBody = JSON.parse(request.Body);
        } else {
            requestBody = {};
        }

        requestBody.url = request.TargetUrl;
        requestBody["events[0]"] = request.WebhookEvent;

        var subscribeResponse = executeAction('Create webhook', JSON.stringify(requestBody));
        var subscribeResponseAsJSON = JSON.parse(subscribeResponse);
        if (subscribeResponseAsJSON.data && subscribeResponseAsJSON.data.id) {
            return {
                Success: true,
                Data: JSON.stringify({
                    WebhookId: subscribeResponseAsJSON.data.id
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
        var unsubscribeResponse = executeAction('Delete webhook', JSON.stringify({
            webhookId: subscriptionData.WebhookId,
        }));
        return {
            Success: true
        };
    }
};
