var action = {
    pre: function (request) {

        var requestBody = JSON.parse(request.Body);
        request.Body = request.Body.replace(/"groups": (\d+)/g, '"groups": "$1"');
        request.Body = request.Body.replace(/"segments": (\d+)/g, '"segments": "$1"');
        if (request.Body != "") {
            requestBody = __Lib.removeNullOrEmptyFields(JSON.parse(request.Body));
        } else {
            requestBody = {};
        }
        if (requestBody && requestBody.groups) {
            requestBody.groups = requestBody.groups.split(",");
        }
        if (requestBody && requestBody.segments) {
            requestBody.segments = requestBody.segments.split(",");
        }

        /*Pre: Injected code begins*/
        /*Pre: Injected code ends*/
        return {
            SkipCharset: true,
            Body: JSON.stringify(requestBody)
        };
    },
    post: function (response) {
        var result = __Lib.checkError(response),
        responseBody = JSON.parse(response.Body),
        filterObj = {};
        if (responseBody.message == "Server Error") {
            result.message = "Kindly provide valid inputs.";
            result.fn = "softError";
        }
        if (result.isErrorFound) {
            return __Lib.returnError(result, response);
        }
        var allObjects = [],
        innerArray;
        if (responseBody.data && responseBody.data.filter && Array.isArray(responseBody.data.filter) && responseBody.data.filter.length > 0) {
            for (var i = 0; i < responseBody.data.filter.length; i++) {
                innerArray = responseBody.data.filter[i];
                for (var j = 0; j < innerArray.length; j++) {
                    allObjects.push(innerArray[j]);
                }
            }
            responseBody.data.filter = allObjects;
        }

        var concatenatedStrings = [];
        if (responseBody.data && responseBody.data.filter_for_humans && Array.isArray(responseBody.data.filter_for_humans) && responseBody.data.filter_for_humans.length > 0) {
            for (var k = 0; k < responseBody.data.filter_for_humans.length; k++) {
                innerArray = responseBody.data.filter_for_humans[k];
                var concatenatedString = innerArray.join(', ');
                concatenatedStrings.push(concatenatedString);
            }
            responseBody.data.filter_for_humans = concatenatedStrings.join(', ');
        }
        // if (responseBody.data && responseBody.data.filter && Array.isArray(responseBody.data.filter) && responseBody.data.filter.length > 0) {
        //     responseBody.data.filter.forEach(function(filter) {
        //         if (Array.isArray(filter) && filter.length > 0) {
        //             filter.forEach(function(single_filter) {
        //                 if (single_filter.args && single_filter.operator) {
        //                     if (Array.isArray(single_filter.args) && single_filter.args.length > 0) {
        //                         single_filter.args = single_filter.args.join(",");
        //                     }
        //                     // filterObj[single_filter["operator"]] = single_filter.args;
        //                 }
        //             });
        //         }
        //     });

        //     // responseBody.data.filter = filterObj;
        // }
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/

        return success(JSON.stringify(responseBody));
    }
};