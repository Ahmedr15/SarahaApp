import { hash as argonHash } from "argon2";
import { hash as bcryptHash,compare } from "bcrypt";


export const createHash=async (password,algo="bycrypt")=>{
    const createdHash=bcryptHash(password,10)
    // const createdHash=await argonHash(password,{
    //     memoryCost: 1024*1024
    // })
    return createdHash
}

export const compareHash=async (password,hashedPassword)=>{
    const result=await compare(password,hashedPassword)
    return result
}