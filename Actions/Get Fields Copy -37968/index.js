var action = {
    post: function (response) {

        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
        //var responseBody = JSON.parse(response.Body);
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/
         return success(response.Body);
      //  return app.toIntegratelyFields(response);
    }
};