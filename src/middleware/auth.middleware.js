import { errorResponse } from "../Utils/error.response.js"
import { userModel } from "../DB/Model/user.model.js"
import  jwt  from 'jsonwebtoken';
import { StatusCodes } from "http-status-codes";


export const auth = async (req, res, next) => {
    const{user}=await decodeToken({authorization:req.headers.authorization})
    req.user = user
    next()
}


export const decodeToken = async ({ authorization, tokenType })=>{
    if (!authorization || !authorization.startsWith("Bearer")) {
        errorResponse({ msg: "In valid token", statuscode: StatusCodes.UNAUTHORIZED })
    }
    const token = authorization.split(" ")[1]
    let tokenSecret
    switch (tokenType) {
        case "refresh":
            tokenSecret=process.env.REFRESH_TOKEN_SECRET
            break;
    
        default:
            tokenSecret=process.env.ACCESS_TOKEN_SECRET
            break;
    }
    const payload = jwt.verify(token, tokenSecret)
    const user = await userModel.findById(payload._id)
    if (!user) {
        errorResponse({ msg: "User not found", statuscode: StatusCodes.NOT_FOUND })
    }
    if(!user.confirmedAt){
        errorResponse({msg:"Confirm first",statuscode:StatusCodes.UNAUTHORIZED})
    }
    return{
        user
    }
}


export const authorizationUser=(...roles)=>{
    return async(req,res,next)=>{
        if(!roles.includes(req.user.role)){
            errorResponse({msg:"Unauthorized",statuscode:StatusCodes.UNAUTHORIZED})
        }
        next()
    }
}