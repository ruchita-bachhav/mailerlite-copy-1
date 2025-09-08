var action = {
    post: function (response) {

        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return success("[]");
        }
        var responseBody = JSON.parse(response.Body);
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/
        if(responseBody.data && Array.isArray(responseBody.data)){
            return success(JSON.stringify(responseBody.data));
        }
        else
        {
            return success("[]");
        }
    }
};