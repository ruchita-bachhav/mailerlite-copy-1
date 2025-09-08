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
         requestBody.status="unsubscribed";
        return {
            QueryParams:requestBody,
            // Body: JSON.stringify(requestBody)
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
        if(responseBody.data){
           return success(JSON.stringify(responseBody.data)); 
        }
        
    },
    outputFields: function (responseBody) {
        return executeAction("Get Fields", JSON.stringify({
            type:"output"
        }));
    }
};