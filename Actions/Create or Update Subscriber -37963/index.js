var action = {
    pre: function (request) {
        request.Body = request.Body.replace(/"groups": (\d+)/g, '"groups":"$1"');
        var requestBody;
        if (request.Body != "") {
            requestBody = __Lib.removeNullOrEmptyFields(JSON.parse(request.Body));
        } else {
            requestBody = {};
        }
        /*Pre: Injected code begins*/
        /*Pre: Injected code ends*/
        if (requestBody.groups) {
            requestBody.groups = (requestBody.groups).split();
        }
        return {
            Body: JSON.stringify(requestBody)
        };
    },
    post: function (response) {
        if (response.Body.startsWith("<")) {
            return retry("MailerLite is down, retry after some time!", response.Body);
        }
        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
        var responseBody = JSON.parse(response.Body);
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/
        if (responseBody.data) {
            return success(JSON.stringify(responseBody.data));
        }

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