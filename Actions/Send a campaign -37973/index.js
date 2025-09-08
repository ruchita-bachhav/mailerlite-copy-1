var action = {
    pre: function (request) {
        request.RawBody = request.RawBody.replace(/"campaign_id": (\d+)/g, '"campaign_id": "$1"');
        var requestBody = JSON.parse(request.Body);
        if (request.Body != "") {
            requestBody = __Lib.removeNullOrEmptyFields(JSON.parse(request.Body));
        } else {
            requestBody = {};
        }
        if (requestBody && requestBody.sending_time_test_schedule && requestBody.sending_time_test_schedule[0].date) {
            requestBody.sending_time_test_schedule[0].date = action.formatDate(requestBody.sending_time_test_schedule[0].date);
        }
        if (requestBody && requestBody.resend && requestBody.resend.date) {
            requestBody.resend.date = action.formatDate(requestBody.resend.date);
        }
        if (requestBody && requestBody.schedule && requestBody.schedule.date) {
            requestBody.schedule.date = action.formatDate(requestBody.schedule.date);
        }
        return {
            Body: JSON.stringify(requestBody)
        };
    },
    post: function (response) {
        var result = __Lib.checkError(response);
         var responseBody = JSON.parse(response.Body);
        if (responseBody.message == "Server Error") {
            result.message = "Kindly provide valid inputs.";
            result.fn = "softError";
        }
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
       
        return success(JSON.stringify(responseBody));
    },
    formatDate: function (inputDate) {
        var parsedDate = new Date(Date.parse(inputDate));
        if (isNaN(parsedDate)) {
            return "Invalid Date";
        }
        var year = parsedDate.getFullYear();
        var month = ("0" + (parsedDate.getMonth() + 1)).slice(-2);
        var day = ("0" + parsedDate.getDate()).slice(-2);
        var formattedDate = year + "-" + month + "-" + day;
        return formattedDate;
    }
};