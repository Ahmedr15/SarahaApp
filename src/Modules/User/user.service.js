import { StatusCodes } from "http-status-codes";
import { errorResponse } from "../../Utils/error.response.js";
import { userModel } from './../../DB/Model/user.model.js';
import { decodeToken } from "../../middleware/auth.middleware.js";
import jwt from "jsonwebtoken"
import { createHash, compareHash } from "../../Utils/Security/hash.js";
import { random } from "../../Utils/Email/createOTP.js";
import { sendEmail } from "../../Utils/Email/sendEmail.js";
import { emailTemplate } from './../../Utils/Email/emailTemplate.js';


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
        to: "ahmedreda0567@gmail.com",
        subject: "Hello from Saraha",
        html: emailTemplate({ otp: OTP, subject: "Hello from Saraha" })
    })
    const user = await userModel.create({ fullName, otp: { code: OTP }, email, password: await createHash(password), bio, gender, phone, age, userName })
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
    const accessToken = jwt.sign({
        _id: user._id,
        email: user.email
    }, process.env.ACCESS_TOKEN_SECRET, {
        expiresIn: "3Min"
    })
    const refreshToken = jwt.sign({
        _id: user._id,
        email: user.email
    }, process.env.REFRESH_TOKEN_SECRET, {
        expiresIn: "2D"
    })
    return {
        data: {
            accessToken,
            refreshToken
        }
    }
}

export const refreshTokenService = async (authorization) => {
    const { user } = await decodeToken({ authorization, tokenType: "refresh" })
    const accessToken = jwt.sign({
        _id: user._id,
        email: user.email
    }, process.env.ACCESS_TOKEN_SECRET, {
        expiresIn: "3Min"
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
    if (!user.otp || user.otp.expiresIn < Date.now()) {
        errorResponse({
            msg: "OTP expired",
            statuscode: StatusCodes.BAD_REQUEST
        })
    }
    if (user.otp.code != otp) {
        errorResponse({
            msg: "OTP not found",
            statuscode: StatusCodes.BAD_REQUEST
        })
    }
    user.confirmedAt=Date.now()
    await user.save()
    return{
        data:{}
    }
}