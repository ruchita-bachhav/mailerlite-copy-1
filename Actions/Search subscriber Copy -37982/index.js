var action = {
    post: function (response) {
        var result = __Lib.checkError(response);
        var rawBody = JSON.parse(response.RawBody);
        if (!rawBody.email || (result.isErrorFound && result.fn == "softError")) {
            return success(JSON.stringify({
                "data": {}
            }));
        }
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
        var responseBody = JSON.parse(response.Body);
        if (responseBody.data) {
            return success(JSON.stringify(responseBody.data));
        }
    },
    outputFields: function (responseBody) {
        return executeAction("Get Fields", JSON.stringify({
            type: "output"
        }));
    }
};