var action = {
    post: function (response) {
        var responseBody = JSON.parse(response.Body);
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/
        if (responseBody.data && Array.isArray(responseBody.data) && responseBody.data.length > 0) {
            var body = responseBody.data[0];
            var sampleBody = {};
            if (body.id) {
                body.forget_at = null;
                sampleBody.subscriber = body;
                sampleBody.automation = {
                    "id": "",
                    "name": ""
                };
            }
          return success(JSON.stringify(sampleBody));  
        }
     else
    {
        return error("Record not received", response.Body);
    }
    
}
};