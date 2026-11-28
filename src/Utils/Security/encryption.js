import crypto from "node:crypto"
import { errorResponse } from './../error.response';
import { StatusCodes } from "http-status-codes";

const secretKey=Buffer.from("afdsjhafbiuwbisjasfhiuhajsbwgosj")
export const encryption=(data)=>{
    const iv=crypto.randomBytes(16)
    const cipher=crypto.createCipheriv("aes-256-cbc",secretKey,iv)
    const cipherText=cipher.update(data,"utf8","hex")
    cipherText+=cipher.final()
    return `${iv.toString("hex")}:${cipherText}`
}


export const decryption=(encrypted)=>{
    const [iv,cipherText]=encrypted.split(":")
    if(!iv || !cipherText){
        errorResponse({
            msg:"Invalid password",
            statuscode:StatusCodes.BAD_REQUEST
        })
    }
    const binaryIv=Buffer.from(iv,"hex")
    const decipher=crypto.createDecipheriv("aes-256-cbc",secretKey,iv)
    const plainText=decipher.update(cipherText,"hex","utf8")
    plainText+=decipher.final()
    return plainText
}