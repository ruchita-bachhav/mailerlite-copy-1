var action = {
    post: function (response) {
        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return success("[]");
        }
        var responseBody = JSON.parse(response.Body);
        if (responseBody.data && Array.isArray(responseBody.data) && responseBody.data.length > 0) {
            return success(JSON.stringify(responseBody.data));
        } else
        {
            return success("[]");
        }
    }
};