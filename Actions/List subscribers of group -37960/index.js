var action = {
    post: function (response) {

        var result = __Lib.checkError(response);
        if (result.isErrorFound) {
            return success("[]");
        }
        var responseBody = JSON.parse(response.Body);
        /*Post: Injected code begins*/
        /*Post: Injected code ends*/
         var optionArray=[];
        if(responseBody.data && Array.isArray(responseBody.data) && responseBody.data.length>0){
            responseBody.data.forEach(function(objects){
                optionArray.push(objects.id+"|"+objects.email+" ");
            });
        }
        var fieldArray=[{
            name:"subscriber_id",
            label:"Email",
            isRequired: true,
            type:"Dropdown",
            choices:optionArray.join()
        }];
        return success(JSON.stringify(fieldArray));
    }
};