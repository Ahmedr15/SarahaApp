import { errorResponse } from "../Utils/error.response.js"
import { userModel } from "../DB/Model/user.model.js"
import  jwt  from 'jsonwebtoken';
import { StatusCodes } from "http-status-codes";
import { redisClient } from "../DB/redis.connection.js";
import { userSessionJwtIdKey } from "../Utils/redisServices.js";


export const auth = async (req, res, next) => {
    const{user,jti}=await decodeToken({authorization:req.headers.authorization})
    req.user = user
    req.jti=jti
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
    const {jti}=payload
    if(!jti){
        errorResponse({msg:"In valid token",statuscode:StatusCodes.BAD_REQUEST})
    }
    const redisJTI=await redisClient.get(userSessionJwtIdKey(user._id,jti))
    if(!redisJTI){
        errorResponse({msg:"You are logged out",statuscode:StatusCodes.NOT_FOUND})
    }
    return{
        user,
        jti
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