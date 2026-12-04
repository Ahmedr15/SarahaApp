import { StatusCodes } from "http-status-codes"
import { userModel } from "../../DB/Model/user.model.js"
import { errorResponse } from "../../Utils/error.response.js"
import { messageModel } from './../../DB/Model/message.model.js';
export const sendMessage=async(content,images,to)=>{
    const user=await userModel.findById(to)
    if(!user){
        errorResponse({msg:"User not found",statuscode:StatusCodes.NOT_FOUND})
    }
    const message=await messageModel.create({content,images,to})
    return{
        data:{
            message
        }
    }
}