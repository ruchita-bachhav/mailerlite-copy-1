var action = {
    subscribe: function (request) {
        var body = {};
        body.url = request.TargetUrl;
        body["events[0]"] = request.WebhookEvent;

        var webhooksList = executeAction("List all webhooks", "");
        if (webhooksList.startsWith("[")) {
            var webhooksListAsJson = JSON.parse(webhooksList);
            var isWebhookAlreadySubscribed = false;
            var id;
            if (webhooksListAsJson && Array.isArray(webhooksListAsJson) && webhooksListAsJson.length > 0) {
                webhooksListAsJson.forEach(function(webhook) {
                    if (webhook.url && request.TargetUrl && webhook.url == request.TargetUrl && webhook.events.includes(request.WebhookEvent)) {
                        isWebhookAlreadySubscribed = true;
                        id = webhook.id;
                    }
                });
            }
            if (!isWebhookAlreadySubscribed) {
                var subscribeResponse = executeAction('Create webhook', JSON.stringify(body));
                var subscribeBody = JSON.parse(subscribeResponse);
                if (subscribeBody.data && subscribeBody.data.id) {
                    return {
                        Success: true,
                        Data: JSON.stringify({
                            WebhookId: subscribeBody.data.id,
                        })
                    };
                } else
                {
                    return {
                        Success: false
                    };
                }
            } else {
                return {
                    Success: true,
                    Data: JSON.stringify({
                        WebhookId: id
                    })
                };
            }
        } else
        {
            //return error
            return {
                success: false
            };
        }
    },
    unsubscribe: function (request) {
        /*var subscriptionData=JSON.parse(request.SubscriptionData);
        var unsubscribeResponse = executeAction('Delete webhook', JSON.stringify({
             webhookId:subscriptionData.WebhookId,
        }));*/
        return {
            Success: true
        };
    },
};