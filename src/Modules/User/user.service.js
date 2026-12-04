import { StatusCodes } from "http-status-codes";
import { errorResponse } from "../../Utils/error.response.js";
import { userModel } from './../../DB/Model/user.model.js';
import { decodeToken } from "../../middleware/auth.middleware.js";
import jwt from "jsonwebtoken"
import { createHash, compareHash } from "../../Utils/Security/hash.js";
import { random } from "../../Utils/Email/createOTP.js";
import { sendEmail } from "../../Utils/Email/sendEmail.js";
import { emailTemplate } from './../../Utils/Email/emailTemplate.js';
import { attemptsKey, confirmEmailKey, resendOTPKey, blocksKey, blocksNumber, prefix, resetPasswordKey, userSessionJwtIdKey } from "../../Utils/redisServices.js";
import { redisClient } from "../../DB/redis.connection.js";
import { nanoid } from "nanoid";

const calcBlockSecs = (count) => {
    const blockMins = [5, 15, 30, 300, 1440]
    const index = Math.min(count, blockMins.length)
    return blockMins[index - 1] * 60
}


export const signUpService = async ({ fullName, email, password, bio, gender, phone, age, userName }) => {
    const [checkEmail, checkUserName] = await Promise.all([
        userModel.findOne({ email }),
        userModel.findOne({ userName })
    ])
    if (checkEmail, checkUserName) {
        errorResponse({
            msg: `${checkEmail ? "Email" : "Username"} already exists`,
            statuscode: StatusCodes.BAD_REQUEST
        })
    }
    const OTP = random()
    await sendEmail({
        to: email,
        subject: "Hello from Saraha",
        html: emailTemplate({ otp: OTP, subject: "Hello from Saraha" })
    })
    const user = await userModel.create({ fullName, email, password: await createHash(password), bio, gender, phone, age, userName })

    const redisKey = confirmEmailKey(user._id)
    await redisClient.set(redisKey, await createHash(OTP), {
        expiration: {
            type: "Ex",
            value: 5 * 60
        }
    })
    await redisClient.set(resendOTPKey(user._id), 0, {
        expiration: {
            type: "Ex",
            value: 60
        }
    })
    await redisClient.incr(attemptsKey(user._id))
    return {
        data: {
            user
        }
    }
}

export const loginService = async (userData) => {
    const [checkEmail, checkUserName] = await Promise.all([
        userModel.findOne({ email: userData.identifier }),
        userModel.findOne({ userName: userData.identifier })
    ])
    const user = checkEmail || checkUserName
    if (!user) {
        errorResponse({ msg: "In valid credentials", statuscode: StatusCodes.NOT_FOUND })
    }
    if (!await compareHash(userData.password, user.password)) {
        errorResponse({ msg: "In valid credentials", statuscode: StatusCodes.NOT_FOUND })
    }
    const jwtID=nanoid()
    const accessToken = jwt.sign({
        _id: user._id,
        email: user.email
    }, process.env.ACCESS_TOKEN_SECRET, {
        expiresIn: "3Min",
        jwtid:jwtID
    })
    const refreshToken = jwt.sign({
        _id: user._id,
        email: user.email
    }, process.env.REFRESH_TOKEN_SECRET, {
        expiresIn: "2D",
        jwtid:jwtID
    })
    await redisClient.set(userSessionJwtIdKey(user._id,jwtID),jwtID,{
        expiration:{
            type:"Ex",
            value:2*24*60*60
        }
    })
    return {
        data: {
            accessToken,
            refreshToken
        }
    }
}

export const refreshTokenService = async (authorization) => {
    const { user,jti } = await decodeToken({ authorization, tokenType: "refresh" })
    const accessToken = jwt.sign({
        _id: user._id,
        email: user.email
    }, process.env.ACCESS_TOKEN_SECRET, {
        expiresIn: "3Min",
        jwtid:jti
    })
    return {
        data: {
            accessToken
        }
    }
}


export const confirmEmail = async (email, otp) => {
    const user = await userModel.findOne({
        email,
        confirmedAt: {
            $exists: false
        }
    })
    if (!user) {
        errorResponse({
            msg: "User not found",
            statuscode: StatusCodes.NOT_FOUND
        })
    }
    //await checkOTP(user, otp)
    const OTP = await redisClient.get(confirmEmailKey(user._id))
    if (!OTP) {
        errorResponse({ msg: "OTP not found", statuscode: StatusCodes.NOT_FOUND })
    }
    const isBlocked = await redisClient.get(blocksKey(user._id))
    if (isBlocked) {
        const blockedTtl = await redisClient.ttl(blocksKey(user._id))
        errorResponse({
            msg: `Try confirm again after ${Math.round(blockedTtl / 60)} Mins`,
            statuscode: StatusCodes.BAD_REQUEST
        })
    }
    const isOtpCorrect = await compareHash(otp, OTP)
    if (!isOtpCorrect) {
        const attempts = await redisClient.incr(attemptsKey(user._id))
        if (attempts >= 5) {
            const blocksCount = await redisClient.incr(blocksNumber(user._id))
            await redisClient.set(blocksKey(user._id), 0, {
                expiration: {
                    type: "Ex",
                    value: calcBlockSecs(blocksCount)
                }
            })
            await redisClient.set(attemptsKey(user._id), 0)
            errorResponse({
                msg: `Try confirm again after ${Math.round(calcBlockSecs(blocksCount) / 60)} Mins`,
                statuscode: StatusCodes.BAD_REQUEST
            })
        } else {
            errorResponse({ msg: "OTP not found", statuscode: StatusCodes.NOT_FOUND })
        }
    }
    user.confirmedAt = Date.now()
    await user.save()
    const userKeys = await redisClient.keys(`${prefix(user._id)}*`)
    await redisClient.del(userKeys)
    return
}



export const resendEmailOtp = async (email) => {
    const user = await userModel.findOne({
        email, confirmedAt: {
            $exists: false
        }
    })
    if (!user) {
        errorResponse({ msg: "User not found", statuscode: StatusCodes.NOT_FOUND })
    }
    const blockTtl = await redisClient.ttl(blocksKey(user._id));
    if (blockTtl > 0) {
        errorResponse({
            msg: `You are blocked. Try again after ${Math.round(blockTtl / 60)} Mins`,
            statuscode: StatusCodes.TOO_MANY_REQUESTS
        });
    }

    const resendTtl = await redisClient.ttl(resendOTPKey(user._id));
    if (resendTtl > 0) {
        errorResponse({
            msg: `Try again after ${resendTtl} Seconds`,
            statuscode: StatusCodes.TOO_MANY_REQUESTS
        });
    }
    const attempts = await redisClient.incr(attemptsKey(user._id))
    if (attempts >= 5) {
        const blocksCount = await redisClient.incr(blocksNumber(user._id))
        await redisClient.set(blocksKey(user._id), 0, {
            expiration: {
                type: "Ex",
                value: calcBlockSecs(blocksCount)
            }
        })
        await redisClient.set(attemptsKey(user._id), 0)
    }
    await redisClient.set(resendOTPKey(user._id), 0, {
        expiration: {
            type: "Ex",
            value: 60
        }
    })
    const OTP = random()
    await sendEmail({
        to: email,
        subject: "Hello from Saraha",
        html: emailTemplate({ otp: OTP, subject: "Hello from Saraha" })
    })
    const redisKey = confirmEmailKey(user._id)
    await redisClient.set(redisKey, await createHash(OTP), {
        expiration: {
            type: "Ex",
            value: 5 * 60
        }
    })
    return

}



export const forgetPasswordOTP = async (email) => {
    const user = await userModel.findOne({ email })
    if (!user) {
        errorResponse({ msg: "User not found", statuscode: StatusCodes.NOT_FOUND })
    }
    const blockTtl = await redisClient.ttl(blocksKey(user._id));
    if (blockTtl > 0) {
        errorResponse({
            msg: `You are blocked. Try again after ${Math.round(blockTtl / 60)} Mins`,
            statuscode: StatusCodes.TOO_MANY_REQUESTS
        });
    }

    const resendTtl = await redisClient.ttl(resendOTPKey(user._id));
    if (resendTtl > 0) {
        errorResponse({
            msg: `Try again after ${resendTtl} Seconds`,
            statuscode: StatusCodes.TOO_MANY_REQUESTS
        });
    }
    const attempts = await redisClient.incr(attemptsKey(user._id))
    if (attempts >= 5) {
        const blocksCount = await redisClient.incr(blocksNumber(user._id))
        await redisClient.set(blocksKey(user._id), 0, {
            expiration: {
                type: "Ex",
                value: calcBlockSecs(blocksCount)
            }
        })
        await redisClient.set(attemptsKey(user._id), 0)
    }
    await redisClient.set(resendOTPKey(user._id), 0, {
        expiration: {
            type: "Ex",
            value: 60
        }
    })
    const OTP = random()
    const redisKey = resetPasswordKey(user._id)
    await redisClient.set(redisKey, await createHash(OTP), {
        expiration: {
            type: "Ex",
            value: 5 * 60
        }
    })
    sendEmail({ to: email, subject: "Forget password", html: emailTemplate({ otp: OTP, subject: "Forget password" }) })
    return

}

export const resetPassword = async (email, otp, password) => {
    const user = await userModel.findOne({
        email
    })
    if (!user) {
        errorResponse({
            msg: "User not found",
            statuscode: StatusCodes.NOT_FOUND
        })
    }
    //await checkOTP(user, otp)
    const OTP = await redisClient.get(resetPasswordKey(user._id))
    if (!OTP) {
        errorResponse({ msg: "OTP not found", statuscode: StatusCodes.NOT_FOUND })
    }
    const isBlocked = await redisClient.get(blocksKey(user._id))
    if (isBlocked) {
        const blockedTtl = await redisClient.ttl(blocksKey(user._id))
        errorResponse({
            msg: `Try confirm again after ${Math.round(blockedTtl / 60)} Mins`,
            statuscode: StatusCodes.BAD_REQUEST
        })
    }
    const isOtpCorrect = await compareHash(otp, OTP)
    if (!isOtpCorrect) {
        const attempts = await redisClient.incr(attemptsKey(user._id))
        if (attempts >= 5) {
            const blocksCount = await redisClient.incr(blocksNumber(user._id))
            await redisClient.set(blocksKey(user._id), 0, {
                expiration: {
                    type: "Ex",
                    value: calcBlockSecs(blocksCount)
                }
            })
            await redisClient.set(attemptsKey(user._id), 0)
            errorResponse({
                msg: `Try confirm again after ${Math.round(calcBlockSecs(blocksCount) / 60)} Mins`,
                statuscode: StatusCodes.BAD_REQUEST
            })
        } else {
            errorResponse({ msg: "OTP not found", statuscode: StatusCodes.NOT_FOUND })
        }
    }
    user.password = await createHash(password)
    await user.save()
    const userKeys = await redisClient.keys(`${prefix(user._id)}*`)
    await redisClient.del(userKeys)
    return

}

export const checkOTP = async (user, otp) => {

    if (!user.otp || user.otp.expiresIn < Date.now()) {
        errorResponse({
            msg: "OTP expired",
            statuscode: StatusCodes.BAD_REQUEST
        })
    }
    if (!await compareHash(otp, user.otp.code)) {
        errorResponse({
            msg: "OTP not found",
            statuscode: StatusCodes.BAD_REQUEST
        })
    }
}

export const logOutFromOneDevice=async (userId,jti)=>{
    const user=await userModel.findByID(userId)
    if(!user){
        errorResponse({msg:"User not found",statuscode:StatusCodes.NOT_FOUND})
    }
    const sessionsKey=await redisClient.keys(userSessionJwtIdKey(userId,jti))
    const deleteCount=await redisClient.del(sessionsKey)
    if(deleteCount<1){
        errorResponse({msg:"Already logged out",statuscode:StatusCodes.BAD_REQUEST})
    }
    return
}

export const logOutFromAllDevices=async (userId)=>{
    const user=await userModel.findByID(userId)
    if(!user){
        errorResponse({msg:"User not found",statuscode:StatusCodes.NOT_FOUND})
    }
    const sessionsKey=await redisClient.keys(`${userSessionJwtIdKey(userId)}*`)
    const deleteCount=await redisClient.del(sessionsKey)
    if(deleteCount<1){
        errorResponse({msg:"Already logged out",statuscode:StatusCodes.BAD_REQUEST})
    }
    return
}