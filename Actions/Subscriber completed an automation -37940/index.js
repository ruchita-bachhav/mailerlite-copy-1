var action = {
    subscribe: function (request) {
        var body = {};
        body.url = request.TargetUrl;
        body["events[0]"]=request.WebhookEvent;
        var subscribeResponse = executeAction('Create webhook', JSON.stringify(body));
        var subscribeBody = JSON.parse(subscribeResponse);
        if(subscribeBody.data && subscribeBody.data.id ){
            return {
                Success: true,
                Data: JSON.stringify({
                    WebhookId: subscribeBody.data.id,
    
                })
            };
        }else{
            return {
                Success: false
            };
        }
    },
    unsubscribe: function (request) {
        var subscriptionData=JSON.parse(request.SubscriptionData);
        var unsubscribeResponse = executeAction('Delete webhook', JSON.stringify({
             webhookId:subscriptionData.WebhookId,
        }));
        return {
            Success: true
        };
    },
     post: function (response) {
        var responseBody = JSON.parse(response.Body);
        var RawBody=JSON.parse(response.RawBody);
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/
        if(RawBody.automation && responseBody.automation && responseBody.automation.id && RawBody.automation==responseBody.automation.id ){
        return success(JSON.stringify(responseBody));  
        }
        return error("Error", response.Body);
    }
};