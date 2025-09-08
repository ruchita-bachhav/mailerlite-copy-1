var action = {
    post: function (response) {
        var responseBody = JSON.parse(response.Body);
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/
        if (responseBody.data && Array.isArray(responseBody.data) && responseBody.data.length > 0) {
            var body = responseBody.data[0];
            var sampleBody = {};
            if (body.id) {
                sampleBody = {
                    "id": body.id,
                    "name": body.name,
                    "total_recipients": "",
                    "preview_url": body.emails[0].preview_url,
                    "date": body.started_at
                };
            }
            return success(JSON.stringify(sampleBody));
        } else
        {
            return error("Record not received", response.Body);
        }
    }
};