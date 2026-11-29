import crypto from "node:crypto"
import { errorResponse } from './../error.response.js';
import { StatusCodes } from "http-status-codes";

const secretKey=Buffer.from("afdsjhafbiuwbisjasfhiuhajsbwgosj")
export const encryption=(data)=>{
    const iv=crypto.randomBytes(16)
    const cipher=crypto.createCipheriv("aes-256-cbc",secretKey,iv)
    let cipherText=cipher.update(data,"utf8","hex")
    cipherText+=cipher.final("hex")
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
    const decipher=crypto.createDecipheriv("aes-256-cbc",secretKey,binaryIv)
    let plainText=decipher.update(cipherText,"hex","utf8")
    plainText+=decipher.final("utf8")
    return plainText
}