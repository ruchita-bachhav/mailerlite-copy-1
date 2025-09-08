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
       if(response.Body==null || response.Body==""){
          response.Body='{}' ;
       }
        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
        var responseBody = JSON.parse(response.Body);
        return success(JSON.stringify(responseBody));
    }
};