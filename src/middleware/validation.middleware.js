import { StatusCodes } from 'http-status-codes';
import { errorResponse } from './../Utils/error.response.js';
export const validationUser = (schema) => {
    return (req, res, next) => {
        const validationErrors = [];
        Object.keys(schema).map((place) => {
            const validationResult = schema[place].safeParse(req[place])
            if (!validationResult.success) {
                validationErrors.push({ [place]: validationResult.error.issues })
            }
        })
        if (validationErrors.length) {
            errorResponse({
                msg: "Validation error",
                statuscode: StatusCodes.BAD_REQUEST,
                options: validationErrors
            })
        }
        next()
    }
}