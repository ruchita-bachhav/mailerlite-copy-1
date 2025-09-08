var action = {
    post: function (response) {
        var responseBody = JSON.parse(response.Body);
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/
        if (responseBody.data && Array.isArray(responseBody.data) && responseBody.data.length > 0) {
            var body = responseBody.data[0];
            if (body.id) {
                body.source="webform";
               body.forget_at=null;
            }
            return success(JSON.stringify(body));
        } else
        {
            return error("Record not received", response.Body);
        }
    }
};