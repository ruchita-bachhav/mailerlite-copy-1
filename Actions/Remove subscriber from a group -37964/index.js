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
        if (response.Body == null || response.Body == "") {
            response.Body = '{"result":"Subscriber Removed From Group"}';
        }
        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
        var responseBody = JSON.parse(response.Body);
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/
        return success(JSON.stringify(responseBody));
    },
    inputFields: function (request) {
        var requestBody = JSON.parse(request);
        if (requestBody.group_id) {
            requestBody.group_id = (requestBody.group_id).replace(/['"]+/g, '');
            return executeAction("List subscribers of group", JSON.stringify({
                group_id: requestBody.group_id,
            }));
        } else {
            return ("[]");
        }
    }
};