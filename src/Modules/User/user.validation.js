import zod from "zod"
import { genderEnum } from './user.type.js';


export const signupSchema = {
    body: zod.strictObject({
        fullName: zod.string().min(2),
        age: zod.int(),
        email: zod.email(),
        phone: zod.string().min(11).max(13),
        userName: zod.string(),
        password: zod.string().min(6),
        gender: zod.enum(genderEnum).optional(),
        bio: zod.string().optional(),
        confirmPassword:zod.string()

    }).refine((arg)=>arg.password==arg.confirmPassword,{
        error:"Password mismatch",
        path:["Password","ConfirmPassword"]
    })
    //,
    // query:zod.strictObject({
    //     id:zod.string()
    // })
}
