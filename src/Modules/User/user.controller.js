import * as userServices from "./user.service.js"
import { Router } from "express"
import { StatusCodes } from "http-status-codes"
import { successResponse } from './../../Utils/success.response.js';
import { auth, authorizationUser } from "../../middleware/auth.middleware.js";
import { roleEnum } from "./user.type.js";
import { signupSchema } from './user.validation.js';
import { validationUser } from "../../middleware/validation.middleware.js";
import { uploadFile } from "../../Utils/multer.js"

export const routes = {
    base: "/users",
    signUp: "/signup", //post
    login: "/login", //post
    profile: "/profile", //get
    refreshToken: "/refresh-token", //post
    confirmEmail: "/confirm-email", //patch
    forgetPassword: "/forget-password", //patch
    resetPassword: "/reset-password", //patch
    uploadFile: "/upload-file", //Post
    resendEmailOtp: "/resend-email-otp", //Post
    logOutFromAllDevices:"/logout-from-all-devices", //Post
    logOutFromOneDevice:"/logout-from-one-device", //Post
}
export const router = Router()


router.post(routes.signUp, validationUser(signupSchema), async (req, res) => {
    const { data } = await userServices.signUpService(req.body)
    return successResponse({
        msg: "New user created",
        statuscode: StatusCodes.CREATED,
        res,
        data
    })
})

router.post(routes.login, async (req, res) => {
    const { data } = await userServices.loginService(req.body)
    return successResponse({
        msg: "Logged in successfully",
        data,
        res,
        statuscode: StatusCodes.ACCEPTED
    })
})

router.get(routes.profile, auth, authorizationUser(roleEnum.user, roleEnum.admin), (req, res) => {
    const user = req.user
    successResponse({ res, data: { user } })
})

router.post(routes.refreshToken, async (req, res) => {
    const { data } = await userServices.refreshTokenService(req.headers.authorization)
    return successResponse({ res, data })
})

router.patch(routes.confirmEmail, async (req, res) => {
    const { otp, email } = req.body
    await userServices.confirmEmail(email, otp)
    successResponse({ res })
})

router.patch(routes.forgetPassword, async (req, res) => {
    const { email } = req.body
    await userServices.forgetPasswordOTP(email)

    successResponse({ res, msg: "OTP sent" })
})

router.patch(routes.resetPassword, async (req, res) => {
    const { email, otp, password } = req.body
    await userServices.resetPassword(email, otp, password)
    successResponse({ msg: "Password reseted successfully", res })
})

router.post(routes.uploadFile, auth, uploadFile().single("image"), async (req, res) => {
    req.user.profileImage = req.file.path
    await req.user.save()
    successResponse({ res })
})

router.post(routes.resendEmailOtp, async (req, res) => {
    const { email } = req.body
    await userServices.resendEmailOtp(email)
    successResponse({ res })
})

router.post(routes.logOutFromOneDevice,auth,async(req,res)=>{
    const {userID}=req.user._id
    const {jti}=req.jti
    await userServices.logOutFromOneDevice(userID,jti)
    successResponse({res})
})

router.post(routes.logOutFromAllDevices,auth,async(req,res)=>{
    const {userID}=req.user._id
    await userServices.logOutFromAllDevices(userID)
    successResponse({res})
})