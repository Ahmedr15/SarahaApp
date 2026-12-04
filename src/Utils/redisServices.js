export const prefix = (userID) => `users:${userID}:`
export const confirmEmailKey = (userID) => `${prefix(userID)}otp:confirmEmail`
export const resendOTPKey = (userID) => `${prefix(userID)}otp:resend`
export const attemptsKey = (userID) => `${prefix(userID)}otp:attempts`
export const blocksKey = (userID) => `${prefix(userID)}otp:blocks`
export const blocksNumber = (userID) => `${prefix(userID)}otp:blocksNumber`
export const resetPasswordKey = (userID) => `${prefix(userID)}otp:resetPassword`
export const userSessionJwtIdKey = (userID, JwtID="") => `${prefix(userID)}${JwtID}`