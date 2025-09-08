var action = {
    post: function (response) {
        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return success("[]");
        }
        var responseBody = JSON.parse(response.Body);
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/
        var optionArray = [];
        if (responseBody.data && Array.isArray(responseBody.data) && responseBody.data.length > 0) {
            return success(JSON.stringify(responseBody.data));
        }
    }
};